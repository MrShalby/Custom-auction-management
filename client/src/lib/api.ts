import { Team, Player, AuctionState, ResultStats, AuctionEvent } from '../types';

const BASE_URL = '/api';
// Keep each open tab bound to the league it loaded, even if another tab switches leagues.
const LEAGUE_ID = localStorage.getItem('auction_league_id');

async function request<T>(url: string, options?: RequestInit, leagueId = LEAGUE_ID): Promise<T> {
  const res = await fetch(`${BASE_URL}${url}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(leagueId ? { 'X-League-Id': leagueId } : {})
    },
    ...options
  });

  if (!res.ok) {
    if (res.status === 401 && options?.method && !url.startsWith('/operator/')) {
      window.dispatchEvent(new Event('operator-session-expired'));
    }
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || `HTTP error! status: ${res.status}`);
  }

  return res.json() as Promise<T>;
}

export interface League { id: string; league_name: string; auction_status: string; team_count: number; player_count: number; created_at: string; }

export function createAuctionReader(leagueId = LEAGUE_ID) {
  return {
    getTeams: () => request<Team[]>('/teams', undefined, leagueId),
    getPlayers: () => request<Player[]>('/players', undefined, leagueId),
    getAuctionState: () => request<AuctionState>('/auction/state', undefined, leagueId),
    getResultsTeams: () => request<Team[]>('/results/teams', undefined, leagueId),
    getResultsHistory: () => request<AuctionEvent[]>('/results/history', undefined, leagueId)
  };
}

export type AuctionReader = ReturnType<typeof createAuctionReader>;

export const api = {
  ...createAuctionReader(),
  getOperatorSession: () => request<{ authenticated: boolean }>('/operator/session'),
  loginOperator: (password: string) => request<{ authenticated: boolean }>('/operator/login', { method: 'POST', body: JSON.stringify({ password }) }),
  logoutOperator: () => request<{ authenticated: boolean }>('/operator/logout', { method: 'POST' }),
  getLeagues: () => request<League[]>('/leagues'),
  createLeague: (name: string) => request<League>('/leagues', { method: 'POST', body: JSON.stringify({ name }) }),
  // Teams API
  createTeam: (team: { name: string; captain_name: string; vice_captain_name: string; starting_balance?: number; max_players?: number }) =>
    request<Team>('/teams', { method: 'POST', body: JSON.stringify(team) }),
  updateTeam: (id: number, team: Partial<Team>) =>
    request<{ message: string }>(`/teams/${id}`, { method: 'PUT', body: JSON.stringify(team) }),
  deleteTeam: (id: number) =>
    request<{ message: string }>(`/teams/${id}`, { method: 'DELETE' }),

  // Players API
  createPlayer: (player: { name: string; role: string; base_price: number; image_url?: string; notes?: string }) =>
    request<Player>('/players', { method: 'POST', body: JSON.stringify(player) }),
  updatePlayer: (id: number, player: Partial<Player>) =>
    request<{ message: string }>(`/players/${id}`, { method: 'PUT', body: JSON.stringify(player) }),
  deletePlayer: (id: number) =>
    request<{ message: string }>(`/players/${id}`, { method: 'DELETE' }),
  bulkUpdatePlayersBasePrice: (playerIds: number[], basePrice: number) =>
    request<{ message: string }>('/players/bulk-base-price', { method: 'POST', body: JSON.stringify({ player_ids: playerIds, base_price: basePrice }) }),

  // Auction Controls API
  updateSettings: (settings: { league_name: string; starting_balance: number; min_bid: number; bid_increment: number; max_players_per_team: number }) =>
    request<{ message: string; state: AuctionState }>('/auction/settings', { method: 'PUT', body: JSON.stringify(settings) }),
  startAuction: () => request<{ message: string; state: AuctionState }>('/auction/start', { method: 'POST' }),
  pauseAuction: () => request<{ message: string; state: AuctionState }>('/auction/pause', { method: 'POST' }),
  resumeAuction: () => request<{ message: string; state: AuctionState }>('/auction/resume', { method: 'POST' }),
  setCurrentPlayer: (player_id: number) =>
    request<{ message: string; state: AuctionState }>('/auction/current-player', { method: 'POST', body: JSON.stringify({ player_id }) }),
  placeBid: (amount?: number) =>
    request<{ message: string; state: AuctionState }>('/auction/bid', { method: 'POST', body: JSON.stringify({ amount }) }),
  correctBid: (player_id: number, previous_amount: number, amount: number) => request<{ message: string; state: AuctionState }>('/auction/correct-bid', { method: 'POST', body: JSON.stringify({ player_id, previous_amount, amount }) }),
  sellPlayer: (team_id: number, player_id: number, bid_amount: number) => request<{ message: string; state: AuctionState }>('/auction/sell', { method: 'POST', body: JSON.stringify({ team_id, player_id, bid_amount }) }),
  markUnsold: () => request<{ message: string; state: AuctionState }>('/auction/unsold', { method: 'POST' }),
  nextPlayer: () => request<{ message: string; state: AuctionState }>('/auction/next-player', { method: 'POST' }),
  undoLastAction: () => request<{ message: string; state: AuctionState }>('/auction/undo-last', { method: 'POST' }),
  finishAuction: () => request<{ message: string; state: AuctionState }>('/auction/finish', { method: 'POST' }),
  // A null team returns a player who was given for free to the unsold list.
  movePlayer: (player_id: number, team_id: number | null) => request<{ message: string }>('/auction/move-player', { method: 'POST', body: JSON.stringify({ player_id, team_id }) }),
  swapPlayers: (player_id: number, other_player_id: number) => request<{ message: string }>('/auction/swap-players', { method: 'POST', body: JSON.stringify({ player_id, other_player_id }) }),
  resetAuction: () => request<{ message: string; state: AuctionState }>('/auction/reset', { method: 'POST' }),

  // Results / History APIs
  getResults: () => request<ResultStats>('/results')
};
export default api;
