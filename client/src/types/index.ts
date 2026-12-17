export interface Team {
  id: number;
  name: string;
  captain_name: string;
  vice_captain_name: string;
  starting_balance: number;
  remaining_balance: number;
  max_players: number;
  created_at?: string;
  players?: Player[];
  players_count?: number;
  spent?: number;
}

export interface Player {
  id: number;
  name: string;
  role: 'Batsman' | 'Bowler' | 'All-rounder' | 'Wicketkeeper' | string;
  base_price: number;
  status: 'available' | 'sold' | 'unsold';
  sold_to_team_id: number | null;
  sold_price: number | null;
  image_url: string;
  notes: string;
  created_at?: string;
  team_name?: string;
}

export interface Bid {
  id: number;
  player_id: number;
  team_id: number;
  amount: number;
  created_at?: string;
  team_name?: string;
}

export interface AuctionSettings {
  league_name: string;
  starting_balance: number;
  min_bid: number;
  bid_increment: number;
  max_players_per_team: number;
  auction_status: 'not_started' | 'active' | 'paused' | 'completed';
  current_player_id: number | null;
  current_highest_bid: number;
  current_highest_team_id: number | null;
}

export interface AuctionState {
  league_name: string;
  starting_balance: number;
  min_bid: number;
  bid_increment: number;
  max_players_per_team: number;
  auction_status: 'not_started' | 'active' | 'paused' | 'completed';
  current_player: Player | null;
  current_highest_bid: number;
  current_highest_team: Team | null;
  available_players_count?: number;
  second_chance_count?: number;
  recent_bids: {
    id: number;
    amount: number;
    created_at: string;
    team_name: string | null;
    team_id: number | null;
    event_type?: string;
  }[];
}

export interface AuctionEvent {
  id: number;
  event_type: 'bid' | 'sold' | 'unsold' | 'undo' | 'reset' | 'start' | 'next-player' | 'completed' | 'squad-change';
  player_id: number | null;
  team_id: number | null;
  amount: number | null;
  description: string;
  created_at?: string;
}

export interface ResultStats {
  total_money_spent: number;
  total_teams: number;
  total_players: number;
  sold_players: number;
  unsold_players: number;
  available_players: number;
}
