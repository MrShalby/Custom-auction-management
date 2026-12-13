import { io, Socket } from 'socket.io-client';

const SOCKET_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || undefined;

export function createAuctionSocket(leagueId: string): Socket {
  return io(SOCKET_URL, { autoConnect: false, auth: { leagueId } });
}

export const socket = createAuctionSocket(localStorage.getItem('auction_league_id') || 'default');

export default socket;
