import { Team, Player, AuctionState, ResultStats, AuctionEvent } from '../types';

const BASE_URL = '/api';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${url}`, {
    headers: {
      'Content-Type': 'application/json'
    },
    ...options
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || `HTTP error! status: ${res.status}`);
  }

  return res.json() as Promise<T>;
}

export const api = {
  // Teams API
  getTeams: () => request<Team[]>('/teams'),
  createTeam: (team: { name: string; captain_name: string; vice_captain_name: string; starting_balance?: number; max_players?: number }) =>
    request<Team>('/teams', { method: 'POST', body: JSON.stringify(team) }),
  updateTeam: (id: number, team: Partial<Team>) =>
    request<{ message: string }>(`/teams/${id}`, { method: 'PUT', body: JSON.stringify(team) }),
  deleteTeam: (id: number) =>
    request<{ message: string }>(`/teams/${id}`, { method: 'DELETE' }),

  // Players API
  getPlayers: () => request<Player[]>('/players'),
  createPlayer: (player: { name: string; role: string; base_price: number; image_url?: string; notes?: string }) =>
    request<Player>('/players', { method: 'POST', body: JSON.stringify(player) }),
  updatePlayer: (id: number, player: Partial<Player>) =>
    request<{ message: string }>(`/players/${id}`, { method: 'PUT', body: JSON.stringify(player) }),
  deletePlayer: (id: number) =>
    request<{ message: string }>(`/players/${id}`, { method: 'DELETE' }),
  bulkUpdatePlayersBasePrice: (playerIds: number[], basePrice: number) =>
    request<{ message: string }>('/players/bulk-base-price', { method: 'POST', body: JSON.stringify({ player_ids: playerIds, base_price: basePrice }) }),

  // Auction Controls API
  getAuctionState: () => request<AuctionState>('/auction/state'),
  updateSettings: (settings: { league_name: string; starting_balance: number; min_bid: number; bid_increment: number; max_players_per_team: number }) =>
    request<{ message: string; state: AuctionState }>('/auction/settings', { method: 'PUT', body: JSON.stringify(settings) }),
  startAuction: () => request<{ message: string; state: AuctionState }>('/auction/start', { method: 'POST' }),
  pauseAuction: () => request<{ message: string; state: AuctionState }>('/auction/pause', { method: 'POST' }),
  resumeAuction: () => request<{ message: string; state: AuctionState }>('/auction/resume', { method: 'POST' }),
  setCurrentPlayer: (player_id: number) =>
    request<{ message: string; state: AuctionState }>('/auction/current-player', { method: 'POST', body: JSON.stringify({ player_id }) }),
  placeBid: (team_id: number, amount?: number) =>
    request<{ message: string; state: AuctionState }>('/auction/bid', { method: 'POST', body: JSON.stringify({ team_id, amount }) }),
  sellPlayer: () => request<{ message: string; state: AuctionState }>('/auction/sell', { method: 'POST' }),
  markUnsold: () => request<{ message: string; state: AuctionState }>('/auction/unsold', { method: 'POST' }),
  nextPlayer: () => request<{ message: string; state: AuctionState }>('/auction/next-player', { method: 'POST' }),
  undoLastAction: () => request<{ message: string; state: AuctionState }>('/auction/undo-last', { method: 'POST' }),
  resetAuction: () => request<{ message: string; state: AuctionState }>('/auction/reset', { method: 'POST' }),

  // Results / History APIs
  getResults: () => request<ResultStats>('/results'),
  getResultsTeams: () => request<Team[]>('/results/teams'),
  getResultsHistory: () => request<AuctionEvent[]>('/results/history')
};
export default api;
