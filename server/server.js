import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import db, { hasLeague, withLeague, currentLeague, listLeagues, createLeague } from './database/db.js';
import { configureOperatorAuth } from './operator-auth.js';
import { playerAvatar, renderPlayerAvatar } from './avatar.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5000;
const PUBLIC_URL = process.env.CLIENT_URL || process.env.RENDER_EXTERNAL_URL || `http://localhost:${PORT}`;

// Middleware
app.set('trust proxy', 1);
app.use(cors({ origin: '*' }));
app.use(express.json());
configureOperatorAuth(app, process.env.OPERATOR_PASSWORD);

app.get('/api/avatars.svg', (req, res) => {
  const name = typeof req.query.name === 'string' ? req.query.name.trim() : '';
  if (!name || name.length > 100) return res.status(400).json({ error: 'Enter a player name of up to 100 characters.' });
  res.type('svg').set('Cache-Control', 'public, max-age=86400').send(renderPlayerAvatar(name));
});

// Each request is scoped to the selected league. The original database remains the default league.
app.get('/api/leagues', (_req, res) => {
  try { res.json(listLeagues()); } catch (error) { res.status(500).json({ error: error.message }); }
});
app.post('/api/leagues', (req, res) => {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name || name.length > 100) return res.status(400).json({ error: 'Enter a league name of up to 100 characters' });
    if (listLeagues().some(league => league.league_name.toLowerCase() === name.toLowerCase())) return res.status(409).json({ error: 'A league with this name already exists' });
    res.status(201).json(createLeague(name));
  } catch (error) { res.status(500).json({ error: error.message }); }
});
app.use('/api', (req, res, next) => {
  const league = req.get('X-League-Id') || 'default';
  if (!hasLeague(league)) return res.status(404).json({ error: 'League not found. Select a league again.' });
  withLeague(league, next);
});

// Create HTTP server & Socket.IO server
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

// Players still to be offered: the available pool, plus unsold players who have not had their second chance.
const SECOND_CHANCE = `p.status = 'unsold' AND
  (SELECT COUNT(*) FROM auction_events e WHERE e.event_type = 'unsold' AND e.player_id = p.id) < 2`;

// Helper: Pick the next player at random. Unsold players return once, after the available pool is empty.
function advanceToNextPlayer() {
  return db.transaction(() => {
    let next = db.prepare("SELECT id, name FROM players WHERE status = 'available' ORDER BY RANDOM() LIMIT 1").get();
    let description = next && `Moved to next available player: ${next.name}`;
    if (!next) {
      next = db.prepare(`SELECT p.id, p.name FROM players p WHERE ${SECOND_CHANCE} ORDER BY RANDOM() LIMIT 1`).get();
      if (!next) return null;
      db.prepare("UPDATE players SET status = 'available' WHERE id = ?").run(next.id);
      description = `Unsold player back for a second chance: ${next.name}`;
    }
    db.prepare('UPDATE auction_settings SET current_player_id = ?, current_highest_bid = 0, current_highest_team_id = NULL WHERE id = 1').run(next.id);
    db.prepare("INSERT INTO auction_events (event_type, player_id, description) VALUES ('next-player', ?, ?)").run(next.id, description);
    return next;
  })();
}

// Helper: Get consolidated auction state
function getAuctionState() {
  const settings = db.prepare('SELECT * FROM auction_settings WHERE id = 1').get();
  if (!settings) {
    return {
      league_name: 'Society Premier League',
      starting_balance: 500000,
      min_bid: 10000,
      bid_increment: 5000,
      max_players_per_team: 11,
      auction_status: 'not_started',
      current_player: null,
      current_highest_bid: 0,
      current_highest_team: null,
      recent_bids: []
    };
  }

  let currentPlayer = null;
  let currentHighestTeam = null;
  let recentBids = [];

  if (settings.current_player_id) {
    currentPlayer = db.prepare('SELECT * FROM players WHERE id = ?').get(settings.current_player_id);
    
    recentBids = db.prepare(`
      SELECT e.id, e.amount, e.created_at, t.name AS team_name, e.team_id, e.event_type
      FROM auction_events e LEFT JOIN teams t ON e.team_id = t.id
      WHERE e.event_type IN ('bid', 'bid_correction') AND e.player_id = ?
      ORDER BY e.id DESC LIMIT 10
    `).all(settings.current_player_id);
  }

  if (settings.current_highest_team_id) {
    currentHighestTeam = db.prepare('SELECT * FROM teams WHERE id = ?').get(settings.current_highest_team_id);
  }

  return {
    league_name: settings.league_name,
    starting_balance: settings.starting_balance,
    min_bid: settings.min_bid,
    bid_increment: settings.bid_increment,
    max_players_per_team: settings.max_players_per_team,
    auction_status: settings.auction_status,
    current_player: currentPlayer,
    current_highest_bid: settings.current_highest_bid || 0,
    current_highest_team: currentHighestTeam,
    recent_bids: recentBids,
    available_players_count: db.prepare("SELECT COUNT(*) AS count FROM players WHERE status = 'available'").get().count,
    second_chance_count: db.prepare(`SELECT COUNT(*) AS count FROM players p WHERE ${SECOND_CHANCE}`).get().count
  };
}

// Helper: Broadcast state update
function broadcastState(event, data = null) {
  const state = getAuctionState();
  io.to(currentLeague()).emit('auction:state', state);
  if (event) {
    io.to(currentLeague()).emit(event, data || state);
  }
}

// Schedule one advance per league, independent of the number of connected screens.
const advanceTimers = new Map();
function cancelAdvance(league = currentLeague()) {
  const timer = advanceTimers.get(league);
  if (timer) clearTimeout(timer);
  advanceTimers.delete(league);
}
function scheduleAdvance(playerId) {
  const league = currentLeague();
  cancelAdvance(league);
  const timer = setTimeout(() => {
    advanceTimers.delete(league);
    withLeague(league, () => {
      try {
        const settings = db.prepare('SELECT * FROM auction_settings WHERE id = 1').get();
        if (settings.auction_status !== 'active' || settings.current_player_id !== playerId) return;
        const player = db.prepare('SELECT status FROM players WHERE id = ?').get(playerId);
        if (player?.status !== 'sold') return;
        if (!advanceToNextPlayer()) return;
        broadcastState('auction:next-player');
      } catch (error) { console.error('Failed to advance to the next player:', error); }
    });
  }, 3000);
  advanceTimers.set(league, timer);
}

// Helper: Sync players' sold status based on team captains and vice captains.
// Leaders picked from the available pool are assigned directly (sold_price = 0).
// Leaders picked from the team's own squad keep their purchase price.
function syncTeamLeaders(teamId, captainName, viceCaptainName) {
  const team = db.prepare('SELECT * FROM teams WHERE id = ?').get(teamId);
  if (!team) return;
  const keep = new Set([captainName, viceCaptainName].filter(Boolean));

  // Release replaced leaders only if they were assigned directly; bought players stay in the squad.
  for (const previous of [team.captain_name, team.vice_captain_name]) {
    if (previous && !keep.has(previous)) {
      db.prepare("UPDATE players SET status = 'available', sold_to_team_id = NULL, sold_price = NULL WHERE name = ? AND sold_to_team_id = ? AND sold_price = 0").run(previous, teamId);
    }
  }

  // Directly assign new leaders that come from the available pool.
  for (const leader of keep) {
    db.prepare("UPDATE players SET status = 'sold', sold_to_team_id = ?, sold_price = 0 WHERE name = ? AND status = 'available'").run(teamId, leader);
  }
}

// Socket.IO event handler
io.on('connection', (socket) => {
  const league = socket.handshake.auth?.leagueId || 'default';
  if (typeof league !== 'string' || !hasLeague(league)) { socket.disconnect(true); return; }
  socket.join(league);
  withLeague(league, () => socket.emit('auction:state', getAuctionState()));
});

// --- API Endpoints ---

// 1. Health Check
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date() });
});

// 2. Teams Endpoints
app.get('/api/teams', (req, res) => {
  try {
    const teams = db.prepare('SELECT * FROM teams').all();
    for (const team of teams) {
      team.players = db.prepare('SELECT * FROM players WHERE sold_to_team_id = ?').all(team.id);
      team.players_count = team.players.length;
      team.spent = team.starting_balance - team.remaining_balance;
    }
    res.json(teams);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/teams', (req, res) => {
  try {
    const { name, captain_name } = req.value || req.body;
    // Vice captain is optional when creating a team; it can be assigned later.
    const vice_captain_name = typeof (req.value || req.body).vice_captain_name === 'string' ? (req.value || req.body).vice_captain_name.trim() : '';
    if (!name || !captain_name) {
      return res.status(400).json({ error: 'Team name and captain are required' });
    }

    const rules = db.prepare('SELECT starting_balance, max_players_per_team FROM auction_settings WHERE id = 1').get();
    const balance = rules.starting_balance;
    const maxPl = rules.max_players_per_team;
    if (vice_captain_name && captain_name === vice_captain_name) return res.status(400).json({ error: 'Captain and vice captain must be different players' });
    if (maxPl < (vice_captain_name ? 2 : 1)) return res.status(400).json({ error: 'Squad capacity is too small to assign the team leadership' });
    const findAvailable = db.prepare("SELECT id FROM players WHERE name = ? AND status = 'available'");
    const captains = findAvailable.all(captain_name);
    const viceCaptains = vice_captain_name ? findAvailable.all(vice_captain_name) : [];
    if (captains.length !== 1) return res.status(400).json({ error: 'Choose an available player with a unique name for captain' });
    if (vice_captain_name && viceCaptains.length !== 1) return res.status(400).json({ error: 'Choose an available player with a unique name for vice captain' });

    const result = db.prepare(`
      INSERT INTO teams (name, captain_name, vice_captain_name, starting_balance, remaining_balance, max_players)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(name, captain_name, vice_captain_name, balance, balance, maxPl);

    const newTeamId = result.lastInsertRowid;
    // Mark captain and vice captain as sold to this new team
    if (captain_name) {
      db.prepare("UPDATE players SET status = 'sold', sold_to_team_id = ?, sold_price = 0 WHERE id = ?").run(newTeamId, captains[0].id);
    }
    if (vice_captain_name) {
      db.prepare("UPDATE players SET status = 'sold', sold_to_team_id = ?, sold_price = 0 WHERE id = ?").run(newTeamId, viceCaptains[0].id);
    }

    broadcastState('teams:updated');
    res.status(201).json({ id: newTeamId, name, captain_name, vice_captain_name, starting_balance: balance, remaining_balance: balance, max_players: maxPl });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/teams/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { name, captain_name, vice_captain_name, starting_balance, remaining_balance, max_players } = req.body;

    const existing = db.prepare('SELECT * FROM teams WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Team not found' });
    }

    const newCaptain = captain_name !== undefined ? captain_name : existing.captain_name;
    // Vice captain may be empty (not assigned yet).
    const newViceCaptain = vice_captain_name !== undefined ? String(vice_captain_name || '').trim() : (existing.vice_captain_name || '');

    if (!newCaptain) return res.status(400).json({ error: 'Choose a captain for the team' });
    if (newViceCaptain && newCaptain === newViceCaptain) return res.status(400).json({ error: 'Choose different players for captain and vice captain' });
    let directAssignments = 0;
    for (const leader of [newCaptain, newViceCaptain].filter(Boolean)) {
      // Preserve legacy leader names, but never take a player from another team.
      if (leader === existing.captain_name || leader === existing.vice_captain_name) continue;
      const candidates = db.prepare('SELECT status, sold_to_team_id FROM players WHERE name = ?').all(leader);
      if (candidates.length !== 1) return res.status(400).json({ error: `Choose a player with a unique name for team leadership` });
      const candidate = candidates[0];
      if (candidate.status === 'available') directAssignments++;
      else if (String(candidate.sold_to_team_id) !== String(id)) return res.status(400).json({ error: `${leader} is not available — choose an available player or one already in this team` });
    }
    if (directAssignments > 0) {
      const keep = [newCaptain, newViceCaptain].filter(Boolean);
      const released = [existing.captain_name, existing.vice_captain_name]
        .filter(previous => previous && !keep.includes(previous))
        .filter(previous => db.prepare('SELECT 1 FROM players WHERE name = ? AND sold_to_team_id = ? AND sold_price = 0').get(previous, id)).length;
      const squadSize = db.prepare('SELECT COUNT(*) AS count FROM players WHERE sold_to_team_id = ?').get(id).count;
      const capacity = max_players !== undefined ? max_players : existing.max_players;
      if (squadSize - released + directAssignments > capacity) return res.status(400).json({ error: 'The squad is full. Choose a vice captain from players already in this team.' });
    }

    // Sync team leaders in players table
    syncTeamLeaders(id, newCaptain, newViceCaptain);

    db.prepare(`
      UPDATE teams
      SET name = ?, captain_name = ?, vice_captain_name = ?, starting_balance = ?, remaining_balance = ?, max_players = ?
      WHERE id = ?
    `).run(
      name !== undefined ? name : existing.name,
      newCaptain,
      newViceCaptain,
      starting_balance !== undefined ? starting_balance : existing.starting_balance,
      remaining_balance !== undefined ? remaining_balance : existing.remaining_balance,
      max_players !== undefined ? max_players : existing.max_players,
      id
    );

    broadcastState('teams:updated');
    res.json({ message: 'Team updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/teams/:id', (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if team has assigned players. Revert their status if team is deleted.
    db.prepare("UPDATE players SET status = 'available', sold_to_team_id = NULL, sold_price = NULL WHERE sold_to_team_id = ?").run(id);

    const result = db.prepare('DELETE FROM teams WHERE id = ?').run(id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Team not found' });
    }

    broadcastState('teams:updated');
    res.json({ message: 'Team deleted and associated players released' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Players Endpoints
app.get('/api/players', (req, res) => {
  try {
    const players = db.prepare(`
      SELECT p.*, t.name as team_name
      FROM players p
      LEFT JOIN teams t ON p.sold_to_team_id = t.id
    `).all();
    res.json(players);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/players', (req, res) => {
  try {
    const { name, role, base_price, image_url, notes } = req.body;
    if (!name || !role) {
      return res.status(400).json({ error: 'Player name and role are required' });
    }

    const price = base_price !== undefined ? base_price : 10000;
    const img = image_url || playerAvatar(name);

    const result = db.prepare(`
      INSERT INTO players (name, role, base_price, status, image_url, notes)
      VALUES (?, ?, ?, 'available', ?, ?)
    `).run(name, role, price, img, notes || '');

    broadcastState('players:updated');
    res.status(201).json({ id: result.lastInsertRowid, name, role, base_price: price, status: 'available', image_url: img, notes: notes || '' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/players/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { name, role, base_price, status, sold_to_team_id, sold_price, image_url, notes } = req.body;

    const existing = db.prepare('SELECT * FROM players WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Player not found' });
    }

    db.prepare(`
      UPDATE players
      SET name = ?, role = ?, base_price = ?, status = ?, sold_to_team_id = ?, sold_price = ?, image_url = ?, notes = ?
      WHERE id = ?
    `).run(
      name !== undefined ? name : existing.name,
      role !== undefined ? role : existing.role,
      base_price !== undefined ? base_price : existing.base_price,
      status !== undefined ? status : existing.status,
      sold_to_team_id !== undefined ? sold_to_team_id : existing.sold_to_team_id,
      sold_price !== undefined ? sold_price : existing.sold_price,
      image_url !== undefined ? image_url : existing.image_url,
      notes !== undefined ? notes : existing.notes,
      id
    );

    broadcastState('players:updated');
    res.json({ message: 'Player updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/players/:id', (req, res) => {
  try {
    const { id } = req.params;
    const existing = db.prepare('SELECT * FROM players WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Player not found' });
    }

    // If player was sold, restore team budget
    if (existing.status === 'sold' && existing.sold_to_team_id && existing.sold_price) {
      db.prepare('UPDATE teams SET remaining_balance = remaining_balance + ? WHERE id = ?')
        .run(existing.sold_price, existing.sold_to_team_id);
    }

    // Check settings: if this was the current player, reset
    const settings = db.prepare('SELECT * FROM auction_settings WHERE id = 1').get();
    if (settings && settings.current_player_id === parseInt(id)) {
      db.prepare('UPDATE auction_settings SET current_player_id = NULL, current_highest_bid = 0, current_highest_team_id = NULL WHERE id = 1').run();
    }

    db.prepare('DELETE FROM players WHERE id = ?').run(id);

    broadcastState('players:updated');
    res.json({ message: 'Player deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Bulk update base prices for players
app.post('/api/players/bulk-base-price', (req, res) => {
  try {
    const { player_ids, base_price } = req.body;
    if (!player_ids || !Array.isArray(player_ids) || base_price === undefined) {
      return res.status(400).json({ error: 'player_ids (array) and base_price (number) are required' });
    }

    const stmt = db.prepare('UPDATE players SET base_price = ? WHERE id = ?');
    const transaction = db.transaction((ids, price) => {
      for (const id of ids) {
        stmt.run(price, id);
      }
    });

    transaction(player_ids, base_price);

    broadcastState('players:updated');
    res.json({ message: `Successfully updated base prices for ${player_ids.length} players.` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Auction Endpoints
app.get('/api/auction/state', (req, res) => {
  res.json(getAuctionState());
});

app.put('/api/auction/settings', (req, res) => {
  try {
    const { league_name, starting_balance, min_bid, bid_increment, max_players_per_team } = req.body;
    const existing = db.prepare('SELECT * FROM auction_settings WHERE id = 1').get();
    
    if (!existing) {
      return res.status(404).json({ error: 'Settings not found' });
    }

    if (max_players_per_team !== undefined) {
      if (!Number.isSafeInteger(max_players_per_team) || max_players_per_team < 2) return res.status(400).json({ error: 'Squad size must be a whole number of at least 2' });
      const overCapacity = db.prepare(`SELECT t.name FROM teams t WHERE
        (SELECT COUNT(*) FROM players p WHERE p.sold_to_team_id = t.id) > ? LIMIT 1`).get(max_players_per_team);
      if (overCapacity) return res.status(400).json({ error: `${overCapacity.name} already has more players than the requested squad size` });
    }
    db.transaction(() => {
      db.prepare(`
        UPDATE auction_settings
        SET league_name = ?, starting_balance = ?, min_bid = ?, bid_increment = ?, max_players_per_team = ?
        WHERE id = 1
      `).run(
        league_name !== undefined ? league_name : existing.league_name,
        starting_balance !== undefined ? starting_balance : existing.starting_balance,
        min_bid !== undefined ? min_bid : existing.min_bid,
        bid_increment !== undefined ? bid_increment : existing.bid_increment,
        max_players_per_team !== undefined ? max_players_per_team : existing.max_players_per_team
      );

      // If starting balance is modified, update existing teams who haven't spent any budget
      if (starting_balance !== undefined && starting_balance !== existing.starting_balance) {
        db.prepare('UPDATE teams SET starting_balance = ?, remaining_balance = ? WHERE starting_balance = remaining_balance')
          .run(starting_balance, starting_balance);
      }

      if (max_players_per_team !== undefined) {
        db.prepare('UPDATE teams SET max_players = ?').run(max_players_per_team);
      }
    })();
    broadcastState('teams:updated');
    res.json({ message: 'Settings updated successfully', state: getAuctionState() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auction/start', (req, res) => {
  try {
    // Set status to active and auto-select next player if none active
    const settings = db.prepare('SELECT * FROM auction_settings WHERE id = 1').get();
    if (settings.auction_status !== 'not_started') return res.status(400).json({ error: 'Auction has already started' });
    if (!db.prepare('SELECT 1 FROM teams LIMIT 1').get()) return res.status(400).json({ error: 'Add a team before starting the auction' });
    if (!db.prepare("SELECT 1 FROM players WHERE status = 'available' LIMIT 1").get()) return res.status(400).json({ error: 'Add an available player before starting the auction' });
    let currentPlayerId = settings.current_player_id;
    let currentHighestBid = settings.current_highest_bid;
    let currentHighestTeamId = settings.current_highest_team_id;

    if (!currentPlayerId) {
      const nextPlayer = db.prepare("SELECT id, base_price FROM players WHERE status = 'available' ORDER BY RANDOM() LIMIT 1").get();
      if (nextPlayer) {
        currentPlayerId = nextPlayer.id;
        currentHighestBid = 0;
        currentHighestTeamId = null;
      }
    }

    db.prepare(`
      UPDATE auction_settings
      SET auction_status = 'active', current_player_id = ?, current_highest_bid = ?, current_highest_team_id = ?
      WHERE id = 1
    `).run(currentPlayerId, currentHighestBid, currentHighestTeamId);

    db.prepare(`
      INSERT INTO auction_events (event_type, description)
      VALUES ('start', 'Auction started')
    `).run();

    broadcastState('auction:start');
    res.json({ message: 'Auction started successfully', state: getAuctionState() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auction/pause', (req, res) => {
  try {
    if (db.prepare('SELECT auction_status FROM auction_settings WHERE id = 1').get().auction_status !== 'active') return res.status(400).json({ error: 'Auction is not active' });
    cancelAdvance();
    db.prepare("UPDATE auction_settings SET auction_status = 'paused' WHERE id = 1").run();
    db.prepare("INSERT INTO auction_events (event_type, description) VALUES ('paused', 'Auction paused')").run();
    broadcastState('auction:state');
    res.json({ message: 'Auction paused successfully', state: getAuctionState() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auction/resume', (req, res) => {
  try {
    if (!['paused', 'completed'].includes(db.prepare('SELECT auction_status FROM auction_settings WHERE id = 1').get().auction_status)) return res.status(400).json({ error: 'Auction is not paused or finished' });
    db.prepare("UPDATE auction_settings SET auction_status = 'active' WHERE id = 1").run();
    db.prepare("INSERT INTO auction_events (event_type, description) VALUES ('resume', 'Auction resumed')").run();
    broadcastState('auction:state');
    const current = getAuctionState().current_player;
    if (current?.status === 'sold') scheduleAdvance(current.id);
    res.json({ message: 'Auction resumed successfully', state: getAuctionState() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auction/current-player', (req, res) => {
  try {
    const { player_id } = req.body;
    if (!player_id) {
      return res.status(400).json({ error: 'Player ID is required' });
    }

    const player = db.prepare('SELECT * FROM players WHERE id = ?').get(player_id);
    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }
    if (player.status !== 'available') {
      return res.status(400).json({ error: `Player is already ${player.status}` });
    }

    db.prepare(`
      UPDATE auction_settings
      SET current_player_id = ?, current_highest_bid = 0, current_highest_team_id = NULL
      WHERE id = 1
    `).run(player_id);

    db.prepare(`
      INSERT INTO auction_events (event_type, player_id, description)
      VALUES ('next-player', ?, ?)
    `).run(player_id, `Selected current player: ${player.name}`);

    broadcastState('auction:current-player');
    res.json({ message: 'Current player set successfully', state: getAuctionState() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auction/bid', (req, res) => {
  try {
    const settings = db.prepare('SELECT * FROM auction_settings WHERE id = 1').get();
    if (settings?.auction_status !== 'active') return res.status(400).json({ error: 'Auction is not active' });
    const player = db.prepare('SELECT * FROM players WHERE id = ?').get(settings.current_player_id);
    if (!player || player.status !== 'available') return res.status(400).json({ error: 'No available player for bidding' });
    const minRequired = settings.current_highest_bid === 0 ? player.base_price : settings.current_highest_bid + settings.bid_increment;
    const amount = req.body.amount === undefined ? minRequired : Number(req.body.amount);
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount < minRequired) return res.status(400).json({ error: `Bid must be at least ${minRequired}` });
    const eligible = db.prepare(`SELECT t.id FROM teams t WHERE t.remaining_balance >= ? AND
      (SELECT COUNT(*) FROM players p WHERE p.sold_to_team_id = t.id) < MIN(t.max_players, ?) LIMIT 1`).get(amount, settings.max_players_per_team);
    if (!eligible) return res.status(400).json({ error: 'No team has enough balance and an available squad slot for this bid' });
    db.transaction(() => {
      db.prepare('UPDATE auction_settings SET current_highest_bid = ?, current_highest_team_id = NULL WHERE id = 1').run(amount);
      db.prepare("INSERT INTO auction_events (event_type, player_id, amount, description) VALUES ('bid', ?, ?, ?)").run(player.id, amount, `Bid of ${amount} for ${player.name}`);
    })();
    broadcastState('auction:bid', { amount });
    res.json({ message: 'Bid placed successfully', state: getAuctionState() });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/auction/correct-bid', (req, res) => {
  try {
    const settings = db.prepare('SELECT * FROM auction_settings WHERE id = 1').get();
    if (settings?.auction_status !== 'active') return res.status(400).json({ error: 'Auction is not active' });
    const player = db.prepare('SELECT * FROM players WHERE id = ?').get(settings.current_player_id);
    if (!player || player.status !== 'available') return res.status(400).json({ error: 'No available player for bidding' });
    const { player_id, previous_amount } = req.body;
    const amount = Number(req.body.amount);
    if (Number(player_id) !== player.id || Number(previous_amount) !== settings.current_highest_bid) return res.status(409).json({ error: 'The player or current bid changed. Review the auction and try again.' });
    if (!Number.isSafeInteger(amount) || amount <= 0) return res.status(400).json({ error: 'Enter a positive whole number of coins' });
    const eligible = db.prepare(`SELECT t.id FROM teams t WHERE t.remaining_balance >= ? AND
      (SELECT COUNT(*) FROM players p WHERE p.sold_to_team_id = t.id) < MIN(t.max_players, ?) LIMIT 1`).get(amount, settings.max_players_per_team);
    if (!eligible) return res.status(400).json({ error: 'No team has enough balance and an available squad slot for this bid' });
    db.transaction(() => {
      db.prepare('UPDATE auction_settings SET current_highest_bid = ?, current_highest_team_id = NULL WHERE id = 1').run(amount);
      db.prepare("INSERT INTO auction_events (event_type, player_id, amount, description) VALUES ('bid_correction', ?, ?, ?)").run(player.id, amount, `Bid corrected from ${settings.current_highest_bid} to ${amount} for ${player.name}`);
    })();
    broadcastState('auction:bid', { amount });
    res.json({ message: 'Bid corrected', state: getAuctionState() });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/auction/sell', (req, res) => {
  try {
    const settings = db.prepare('SELECT * FROM auction_settings WHERE id = 1').get();
    if (settings?.auction_status !== 'active') return res.status(400).json({ error: 'Auction is not active' });
    const { team_id, player_id, bid_amount } = req.body;
    if (!team_id) return res.status(400).json({ error: 'Choose the winning team' });
    if (Number(player_id) !== settings.current_player_id || Number(bid_amount) !== settings.current_highest_bid) return res.status(409).json({ error: 'The player or bid changed. Review the current auction before selling.' });
    if (!settings.current_highest_bid) return res.status(400).json({ error: 'Place a bid before selling' });
    const player = db.prepare('SELECT * FROM players WHERE id = ?').get(settings.current_player_id);
    const team = db.prepare('SELECT * FROM teams WHERE id = ?').get(team_id);
    if (!player || player.status !== 'available') return res.status(400).json({ error: 'Player is no longer available' });
    if (!team) return res.status(404).json({ error: 'Team not found' });
    const count = db.prepare('SELECT COUNT(*) AS count FROM players WHERE sold_to_team_id = ?').get(team.id).count;
    if (count >= Math.min(team.max_players, settings.max_players_per_team)) return res.status(400).json({ error: `${team.name} has reached its squad limit` });
    if (team.remaining_balance < settings.current_highest_bid) return res.status(400).json({ error: `${team.name} does not have enough balance` });
    db.transaction(() => {
      db.prepare("UPDATE players SET status = 'sold', sold_to_team_id = ?, sold_price = ? WHERE id = ?").run(team.id, settings.current_highest_bid, player.id);
      db.prepare('UPDATE teams SET remaining_balance = remaining_balance - ? WHERE id = ?').run(settings.current_highest_bid, team.id);
      db.prepare('UPDATE auction_settings SET current_highest_team_id = ? WHERE id = 1').run(team.id);
      db.prepare("INSERT INTO auction_events (event_type, player_id, team_id, amount, description) VALUES ('sold', ?, ?, ?, ?)").run(player.id, team.id, settings.current_highest_bid, `SOLD: Player ${player.name} sold to ${team.name} for ${settings.current_highest_bid}`);
    })();
    broadcastState('auction:sold');
    scheduleAdvance(player.id);
    res.json({ message: 'Player sold successfully', state: getAuctionState() });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/auction/unsold', (req, res) => {
  try {
    const settings = db.prepare('SELECT * FROM auction_settings WHERE id = 1').get();
    if (settings?.auction_status !== 'active') return res.status(400).json({ error: 'Auction is not active' });
    if (!settings || !settings.current_player_id) {
      return res.status(400).json({ error: 'No active player to mark unsold' });
    }

    const player = db.prepare('SELECT * FROM players WHERE id = ?').get(settings.current_player_id);
    if (player.status !== 'available') {
      return res.status(400).json({ error: 'Player is already sold or unsold' });
    }

    // Execute Unsold Logic
    db.prepare("UPDATE players SET status = 'unsold' WHERE id = ?").run(settings.current_player_id);

    db.prepare(`
      INSERT INTO auction_events (event_type, player_id, description)
      VALUES ('unsold', ?, ?)
    `).run(settings.current_player_id, `UNSOLD: Player ${player.name} marked as unsold`);

    broadcastState('auction:unsold');
    res.json({ message: 'Player marked unsold successfully', state: getAuctionState() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auction/next-player', (req, res) => {
  try {
    const settings = db.prepare('SELECT * FROM auction_settings WHERE id = 1').get();
    if (settings.auction_status !== 'active') return res.status(400).json({ error: 'Auction is not active' });
    const current = settings.current_player_id && db.prepare('SELECT status FROM players WHERE id = ?').get(settings.current_player_id);
    if (current?.status === 'available') return res.status(400).json({ error: 'Complete the current player before advancing' });
    if (!advanceToNextPlayer()) {
      return res.status(400).json({ error: 'Every player has been auctioned. Finish the auction to settle the squads.' });
    }
    cancelAdvance();

    broadcastState('auction:next-player');
    res.json({ message: 'Moved to next player successfully', state: getAuctionState() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auction/undo-last', (req, res) => {
  try {
    // Grab the last sold or unsold event
    const lastEvent = db.prepare("SELECT * FROM auction_events WHERE event_type IN ('sold', 'unsold') ORDER BY id DESC LIMIT 1").get();
    if (!lastEvent) {
      return res.status(400).json({ error: 'No actions to undo' });
    }

    cancelAdvance();
    if (lastEvent.event_type === 'sold') {
      // Revert Player
      db.prepare('UPDATE players SET status = ?, sold_to_team_id = NULL, sold_price = NULL WHERE id = ?')
        .run('available', lastEvent.player_id);
      
      // Revert Team Balance
      db.prepare('UPDATE teams SET remaining_balance = remaining_balance + ? WHERE id = ?')
        .run(lastEvent.amount, lastEvent.team_id);

      // Re-set active player state in settings
      db.prepare('UPDATE auction_settings SET current_player_id = ?, current_highest_bid = ?, current_highest_team_id = ? WHERE id = 1')
        .run(lastEvent.player_id, lastEvent.amount, lastEvent.team_id);
    } else if (lastEvent.event_type === 'unsold') {
      // Revert Player
      db.prepare('UPDATE players SET status = ?, sold_to_team_id = NULL, sold_price = NULL WHERE id = ?')
        .run('available', lastEvent.player_id);

      // Re-set active player state in settings
      db.prepare('UPDATE auction_settings SET current_player_id = ?, current_highest_bid = 0, current_highest_team_id = NULL WHERE id = 1')
        .run(lastEvent.player_id);
    }

    // Undoing after the auction was finished reopens bidding for that player.
    db.prepare("UPDATE auction_settings SET auction_status = 'active' WHERE id = 1 AND auction_status = 'completed'").run();

    // Remove this event and log the undo
    db.prepare('DELETE FROM auction_events WHERE id = ?').run(lastEvent.id);
    db.prepare("INSERT INTO auction_events (event_type, player_id, description) VALUES ('undo', ?, ?)").run(
      lastEvent.player_id,
      `Undid last action (${lastEvent.event_type}) for player ID ${lastEvent.player_id}`
    );

    broadcastState('auction:state');
    res.json({ message: 'Last action successfully undone', state: getAuctionState() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auction/finish', (req, res) => {
  try {
    const settings = db.prepare('SELECT * FROM auction_settings WHERE id = 1').get();
    if (!['active', 'paused'].includes(settings.auction_status)) return res.status(400).json({ error: 'Auction is not running' });
    const current = settings.current_player_id && db.prepare('SELECT status FROM players WHERE id = ?').get(settings.current_player_id);
    if (current?.status === 'available' && settings.current_highest_bid > 0) return res.status(400).json({ error: 'Mark the current player sold or unsold before finishing' });
    cancelAdvance();
    db.transaction(() => {
      // Anyone not bought by now is unsold and can be given to a team.
      db.prepare("UPDATE players SET status = 'unsold' WHERE status = 'available'").run();
      db.prepare("UPDATE auction_settings SET auction_status = 'completed', current_player_id = NULL, current_highest_bid = 0, current_highest_team_id = NULL WHERE id = 1").run();
      db.prepare("INSERT INTO auction_events (event_type, description) VALUES ('completed', 'Auction finished')").run();
    })();
    broadcastState('auction:finish');
    res.json({ message: 'Auction finished', state: getAuctionState() });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// Squad changes after the auction. Coins are never checked or changed; squad limits still apply.
function squadChangeError(player) {
  if (db.prepare('SELECT auction_status FROM auction_settings WHERE id = 1').get().auction_status !== 'completed') return 'Finish the auction before changing squads';
  if (!player) return 'Player not found';
  const team = player.sold_to_team_id && db.prepare('SELECT * FROM teams WHERE id = ?').get(player.sold_to_team_id);
  if (team && [team.captain_name, team.vice_captain_name].includes(player.name)) return `${player.name} leads ${team.name}. Change the team's captain or vice captain first.`;
  return null;
}

// Give an unsold player to a team, move a player between teams, or (team_id null) return a free player to unsold.
app.post('/api/auction/move-player', (req, res) => {
  try {
    const player = db.prepare('SELECT * FROM players WHERE id = ?').get(Number(req.body.player_id));
    const error = squadChangeError(player);
    if (error) return res.status(400).json({ error });
    let team = null;
    if (req.body.team_id === null) {
      if (!player.sold_to_team_id || player.sold_price !== 0) return res.status(400).json({ error: 'Only players given for free can be returned to the unsold list' });
    } else {
      team = db.prepare('SELECT * FROM teams WHERE id = ?').get(Number(req.body.team_id));
      if (!team) return res.status(404).json({ error: 'Team not found' });
      if (player.sold_to_team_id === team.id) return res.status(400).json({ error: `${player.name} is already in ${team.name}` });
      const count = db.prepare('SELECT COUNT(*) AS count FROM players WHERE sold_to_team_id = ?').get(team.id).count;
      if (count >= team.max_players) return res.status(400).json({ error: `${team.name} has reached its squad limit. Swap players instead.` });
    }
    const description = team ? `${player.name} ${player.sold_to_team_id ? 'moved' : 'given'} to ${team.name}` : `${player.name} returned to the unsold list`;
    db.transaction(() => {
      db.prepare('UPDATE players SET status = ?, sold_to_team_id = ?, sold_price = ? WHERE id = ?')
        .run(team ? 'sold' : 'unsold', team?.id ?? null, team ? player.sold_price ?? 0 : null, player.id);
      db.prepare("INSERT INTO auction_events (event_type, player_id, team_id, description) VALUES ('squad-change', ?, ?, ?)").run(player.id, team?.id ?? null, description);
    })();
    broadcastState('teams:updated');
    res.json({ message: description });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/auction/swap-players', (req, res) => {
  try {
    const find = id => db.prepare('SELECT p.*, t.name AS team_name FROM players p LEFT JOIN teams t ON t.id = p.sold_to_team_id WHERE p.id = ?').get(Number(id));
    const first = find(req.body.player_id);
    const second = find(req.body.other_player_id);
    const error = squadChangeError(first) || squadChangeError(second);
    if (error) return res.status(400).json({ error });
    if (!first.sold_to_team_id || !second.sold_to_team_id || first.sold_to_team_id === second.sold_to_team_id) return res.status(400).json({ error: 'Choose two players from different teams' });
    const description = `Swapped ${first.name} (${first.team_name}) with ${second.name} (${second.team_name})`;
    db.transaction(() => {
      const move = db.prepare('UPDATE players SET sold_to_team_id = ? WHERE id = ?');
      move.run(second.sold_to_team_id, first.id);
      move.run(first.sold_to_team_id, second.id);
      db.prepare("INSERT INTO auction_events (event_type, player_id, description) VALUES ('squad-change', ?, ?)").run(first.id, description);
    })();
    broadcastState('teams:updated');
    res.json({ message: description });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/auction/reset', (req, res) => {
  try {
    cancelAdvance();
    // 1. Reset all players
    db.prepare("UPDATE players SET status = 'available', sold_to_team_id = NULL, sold_price = NULL").run();
    
    // 2. Reset team budgets
    db.prepare('UPDATE teams SET remaining_balance = starting_balance').run();
    
    // 3. Clear bids and events
    db.prepare('DELETE FROM bids').run();
    db.prepare('DELETE FROM auction_events').run();

    // 4. Re-assign captains and vice captains to their teams so they don't enter the auction pool
    const teams = db.prepare('SELECT * FROM teams').all();
    for (const team of teams) {
      if (team.captain_name) {
        db.prepare("UPDATE players SET status = 'sold', sold_to_team_id = ?, sold_price = 0 WHERE name = ?").run(team.id, team.captain_name);
      }
      if (team.vice_captain_name) {
        db.prepare("UPDATE players SET status = 'sold', sold_to_team_id = ?, sold_price = 0 WHERE name = ?").run(team.id, team.vice_captain_name);
      }
    }

    // 5. Reset setting pointers
    db.prepare(`
      UPDATE auction_settings
      SET auction_status = 'not_started', current_player_id = NULL, current_highest_bid = 0, current_highest_team_id = NULL
      WHERE id = 1
    `).run();

    db.prepare("INSERT INTO auction_events (event_type, description) VALUES ('reset', 'Auction completely reset by admin')").run();

    broadcastState('auction:reset');
    res.json({ message: 'Auction completely reset successfully', state: getAuctionState() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 5. Results Endpoints
app.get('/api/results', (req, res) => {
  try {
    const totalSpent = db.prepare('SELECT SUM(starting_balance - remaining_balance) as spent FROM teams').get().spent || 0;
    const stats = db.prepare(`
      SELECT 
        (SELECT COUNT(*) FROM teams) as total_teams,
        (SELECT COUNT(*) FROM players) as total_players,
        (SELECT COUNT(*) FROM players WHERE status = 'sold') as sold_players,
        (SELECT COUNT(*) FROM players WHERE status = 'unsold') as unsold_players,
        (SELECT COUNT(*) FROM players WHERE status = 'available') as available_players
    `).get();

    res.json({
      total_money_spent: totalSpent,
      ...stats
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/results/teams', (req, res) => {
  try {
    const teams = db.prepare('SELECT * FROM teams').all();
    for (const team of teams) {
      team.players = db.prepare(`
        SELECT id, name, role, sold_price, sold_price as bought_price, base_price, image_url, notes
        FROM players
        WHERE sold_to_team_id = ?
      `).all(team.id);
      team.spent = team.starting_balance - team.remaining_balance;
    }
    res.json(teams);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/results/history', (req, res) => {
  try {
    const history = db.prepare('SELECT * FROM auction_events ORDER BY created_at DESC').all();
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Resume pending post-sale advances after a server restart.
for (const league of listLeagues()) {
  withLeague(league.id, () => {
    const state = getAuctionState();
    if (state.auction_status === 'active' && state.current_player?.status === 'sold') scheduleAdvance(state.current_player.id);
  });
}

// Production: serve built React app (same origin as API + Socket.IO)
const clientDist = path.resolve(__dirname, '../client/dist');
if (fs.existsSync(path.join(clientDist, 'index.html'))) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) return next();
    res.sendFile(path.join(clientDist, 'index.html'), (err) => (err ? next(err) : undefined));
  });
}

// Start Server
httpServer.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
  if (fs.existsSync(path.join(clientDist, 'index.html'))) {
    console.log(`App UI: ${PUBLIC_URL}`);
  } else {
    console.log(`API only (run Vite client separately for UI)`);
  }
  console.log(`Socket.IO listening for client events`);
});
