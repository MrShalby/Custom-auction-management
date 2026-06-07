import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import db from './database/db.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Middleware
app.use(cors({ origin: '*' })); // Allow all for local use, or specific CLIENT_URL
app.use(express.json());

// Create HTTP server & Socket.IO server
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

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
      SELECT b.id, b.amount, b.created_at, t.name as team_name, t.id as team_id
      FROM bids b
      JOIN teams t ON b.team_id = t.id
      WHERE b.player_id = ?
      ORDER BY b.amount DESC, b.created_at DESC
      LIMIT 10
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
    recent_bids: recentBids
  };
}

// Helper: Broadcast state update
function broadcastState(event, data = null) {
  const state = getAuctionState();
  io.emit('auction:state', state);
  if (event) {
    io.emit(event, data || state);
  }
}

// Helper: Sync players' sold status based on team captains and vice captains
function syncTeamLeaders(teamId, captainName, viceCaptainName) {
  const team = db.prepare('SELECT * FROM teams WHERE id = ?').get(teamId);
  if (team) {
    const prevCaptain = team.captain_name;
    const prevViceCaptain = team.vice_captain_name;

    // If previous captain changed, release them back to the pool
    if (prevCaptain && prevCaptain !== captainName) {
      db.prepare("UPDATE players SET status = 'available', sold_to_team_id = NULL, sold_price = NULL WHERE name = ? AND sold_to_team_id = ?").run(prevCaptain, teamId);
    }
    // If previous vice captain changed, release them back to the pool
    if (prevViceCaptain && prevViceCaptain !== viceCaptainName) {
      db.prepare("UPDATE players SET status = 'available', sold_to_team_id = NULL, sold_price = NULL WHERE name = ? AND sold_to_team_id = ?").run(prevViceCaptain, teamId);
    }
  }

  // Mark the new leaders as sold for 0 price so they are pre-assigned
  if (captainName) {
    db.prepare("UPDATE players SET status = 'sold', sold_to_team_id = ?, sold_price = 0 WHERE name = ?").run(teamId, captainName);
  }
  if (viceCaptainName) {
    db.prepare("UPDATE players SET status = 'sold', sold_to_team_id = ?, sold_price = 0 WHERE name = ?").run(teamId, viceCaptainName);
  }
}

// Socket.IO event handler
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);
  
  // Send initial state on connection
  socket.emit('auction:state', getAuctionState());

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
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
    const { name, captain_name, vice_captain_name, starting_balance, max_players } = req.value || req.body;
    if (!name || !captain_name || !vice_captain_name) {
      return res.status(400).json({ error: 'Team name, captain, and vice captain are required' });
    }

    const balance = starting_balance !== undefined ? starting_balance : 500000;
    const maxPl = max_players !== undefined ? max_players : 11;

    const result = db.prepare(`
      INSERT INTO teams (name, captain_name, vice_captain_name, starting_balance, remaining_balance, max_players)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(name, captain_name, vice_captain_name, balance, balance, maxPl);

    const newTeamId = result.lastInsertRowid;
    // Mark captain and vice captain as sold to this new team
    if (captain_name) {
      db.prepare("UPDATE players SET status = 'sold', sold_to_team_id = ?, sold_price = 0 WHERE name = ?").run(newTeamId, captain_name);
    }
    if (vice_captain_name) {
      db.prepare("UPDATE players SET status = 'sold', sold_to_team_id = ?, sold_price = 0 WHERE name = ?").run(newTeamId, vice_captain_name);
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
    const newViceCaptain = vice_captain_name !== undefined ? vice_captain_name : existing.vice_captain_name;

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
    const img = image_url || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(name)}`;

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

    broadcastState('auction:state');
    res.json({ message: 'Settings updated successfully', state: getAuctionState() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auction/start', (req, res) => {
  try {
    // Set status to active and auto-select next player if none active
    const settings = db.prepare('SELECT * FROM auction_settings WHERE id = 1').get();
    let currentPlayerId = settings.current_player_id;
    let currentHighestBid = settings.current_highest_bid;
    let currentHighestTeamId = settings.current_highest_team_id;

    if (!currentPlayerId) {
      const nextPlayer = db.prepare("SELECT id, base_price FROM players WHERE status = 'available' ORDER BY id ASC LIMIT 1").get();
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
    db.prepare("UPDATE auction_settings SET auction_status = 'active' WHERE id = 1").run();
    db.prepare("INSERT INTO auction_events (event_type, description) VALUES ('resume', 'Auction resumed')").run();
    broadcastState('auction:state');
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
    const { team_id, amount } = req.body;
    if (!team_id) {
      return res.status(400).json({ error: 'Team ID is required' });
    }

    const settings = db.prepare('SELECT * FROM auction_settings WHERE id = 1').get();
    if (!settings || !settings.current_player_id) {
      return res.status(400).json({ error: 'No active player for bidding' });
    }
    if (settings.auction_status !== 'active') {
      return res.status(400).json({ error: 'Auction is not active' });
    }

    const player = db.prepare('SELECT * FROM players WHERE id = ?').get(settings.current_player_id);
    const team = db.prepare('SELECT * FROM teams WHERE id = ?').get(team_id);

    if (!player) return res.status(404).json({ error: 'Active player not found' });
    if (!team) return res.status(404).json({ error: 'Team not found' });

    // Validate squad player count limit
    const boughtCount = db.prepare("SELECT COUNT(*) as count FROM players WHERE sold_to_team_id = ?").get(team_id).count;
    if (boughtCount >= settings.max_players_per_team) {
      return res.status(400).json({ error: `Team ${team.name} has already reached the roster limit of ${settings.max_players_per_team} players` });
    }

    // Determine the minimum required bid
    let minRequired = 0;
    if (settings.current_highest_bid === 0) {
      minRequired = player.base_price;
    } else {
      minRequired = settings.current_highest_bid + settings.bid_increment;
    }

    // Determine actual bid amount
    const bidAmount = amount !== undefined ? parseInt(amount) : minRequired;

    if (bidAmount <= 0) {
      return res.status(400).json({ error: 'Bid amount must be greater than 0' });
    }

    if (bidAmount > team.remaining_balance) {
      return res.status(400).json({ error: `Bid exceeds remaining balance of ${team.remaining_balance} for team ${team.name}` });
    }

    // Validations passed, record the bid
    db.prepare('INSERT INTO bids (player_id, team_id, amount) VALUES (?, ?, ?)').run(settings.current_player_id, team_id, bidAmount);
    db.prepare('UPDATE auction_settings SET current_highest_bid = ?, current_highest_team_id = ? WHERE id = 1').run(bidAmount, team_id);

    db.prepare(`
      INSERT INTO auction_events (event_type, player_id, team_id, amount, description)
      VALUES ('bid', ?, ?, ?, ?)
    `).run(settings.current_player_id, team_id, bidAmount, `Team ${team.name} bid ${bidAmount} for player ${player.name}`);

    broadcastState('auction:bid', { team_id, amount: bidAmount });
    res.json({ message: 'Bid placed successfully', state: getAuctionState() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auction/sell', (req, res) => {
  try {
    const settings = db.prepare('SELECT * FROM auction_settings WHERE id = 1').get();
    if (!settings || !settings.current_player_id) {
      return res.status(400).json({ error: 'No active player to sell' });
    }
    if (!settings.current_highest_team_id || settings.current_highest_bid === 0) {
      return res.status(400).json({ error: 'Cannot sell a player without a valid bidder' });
    }

    const player = db.prepare('SELECT * FROM players WHERE id = ?').get(settings.current_player_id);
    const team = db.prepare('SELECT * FROM teams WHERE id = ?').get(settings.current_highest_team_id);

    if (player.status !== 'available') {
      return res.status(400).json({ error: 'Player is already sold or unsold' });
    }

    // Execute Sell Logic
    // 1. Update player status
    db.prepare("UPDATE players SET status = 'sold', sold_to_team_id = ?, sold_price = ? WHERE id = ?")
      .run(settings.current_highest_team_id, settings.current_highest_bid, settings.current_player_id);
    
    // 2. Deduct team remaining balance
    db.prepare('UPDATE teams SET remaining_balance = remaining_balance - ? WHERE id = ?')
      .run(settings.current_highest_bid, settings.current_highest_team_id);

    // 3. Log event
    db.prepare(`
      INSERT INTO auction_events (event_type, player_id, team_id, amount, description)
      VALUES ('sold', ?, ?, ?, ?)
    `).run(
      settings.current_player_id,
      settings.current_highest_team_id,
      settings.current_highest_bid,
      `SOLD: Player ${player.name} sold to ${team.name} for ${settings.current_highest_bid}`
    );

    // Keep settings current player details on screen, but state updates will reflect it's sold
    broadcastState('auction:sold');
    res.json({ message: 'Player sold successfully', state: getAuctionState() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auction/unsold', (req, res) => {
  try {
    const settings = db.prepare('SELECT * FROM auction_settings WHERE id = 1').get();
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
    const nextPlayer = db.prepare("SELECT id, name FROM players WHERE status = 'available' ORDER BY id ASC LIMIT 1").get();
    if (!nextPlayer) {
      return res.status(400).json({ error: 'No more available players in pool' });
    }

    db.prepare('UPDATE auction_settings SET current_player_id = ?, current_highest_bid = 0, current_highest_team_id = NULL WHERE id = 1')
      .run(nextPlayer.id);

    db.prepare(`
      INSERT INTO auction_events (event_type, player_id, description)
      VALUES ('next-player', ?, ?)
    `).run(nextPlayer.id, `Moved to next available player: ${nextPlayer.name}`);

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
      db.prepare('UPDATE players SET status = ? WHERE id = ?')
        .run('available', lastEvent.player_id);

      // Re-set active player state in settings
      db.prepare('UPDATE auction_settings SET current_player_id = ?, current_highest_bid = 0, current_highest_team_id = NULL WHERE id = 1')
        .run(lastEvent.player_id);
    }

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

app.post('/api/auction/reset', (req, res) => {
  try {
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
        SELECT id, name, role, sold_price as bought_price, base_price, image_url, notes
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

// Start Server
httpServer.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
  console.log(`Socket.IO listening for client events`);
});
