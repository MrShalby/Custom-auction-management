-- Enable foreign keys support in SQLite
PRAGMA foreign_keys = ON;

-- Teams table
CREATE TABLE IF NOT EXISTS teams (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  captain_name TEXT NOT NULL,
  vice_captain_name TEXT NOT NULL,
  starting_balance INTEGER NOT NULL DEFAULT 500000,
  remaining_balance INTEGER NOT NULL DEFAULT 500000,
  max_players INTEGER NOT NULL DEFAULT 11,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Players table
CREATE TABLE IF NOT EXISTS players (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  role TEXT NOT NULL, -- 'Batsman', 'Bowler', 'All-rounder', 'Wicketkeeper'
  base_price INTEGER NOT NULL DEFAULT 10000,
  status TEXT NOT NULL DEFAULT 'available', -- 'available', 'sold', 'unsold'
  sold_to_team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
  sold_price INTEGER,
  image_url TEXT,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Bids table
CREATE TABLE IF NOT EXISTS bids (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Auction Settings table (holds single-row configuration and current auction status)
CREATE TABLE IF NOT EXISTS auction_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  league_name TEXT NOT NULL DEFAULT 'Society Premier League',
  starting_balance INTEGER NOT NULL DEFAULT 500000,
  min_bid INTEGER NOT NULL DEFAULT 10000,
  bid_increment INTEGER NOT NULL DEFAULT 5000,
  max_players_per_team INTEGER NOT NULL DEFAULT 11,
  auction_status TEXT NOT NULL DEFAULT 'not_started', -- 'not_started', 'active', 'paused', 'completed'
  current_player_id INTEGER REFERENCES players(id) ON DELETE SET NULL,
  current_highest_bid INTEGER DEFAULT 0,
  current_highest_team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL
);

-- Auction Events table (for audit trail and undo logic)
CREATE TABLE IF NOT EXISTS auction_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_type TEXT NOT NULL, -- 'bid', 'sold', 'unsold', 'undo', 'reset'
  player_id INTEGER REFERENCES players(id) ON DELETE SET NULL,
  team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
  amount INTEGER,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
