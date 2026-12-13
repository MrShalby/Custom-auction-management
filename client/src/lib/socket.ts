import { io, Socket } from 'socket.io-client';

export function createAuctionSocket(leagueId: string): Socket {
  return io({ autoConnect: false, auth: { leagueId } });
}

export const socket = createAuctionSocket(localStorage.getItem('auction_league_id') || 'default');

export default socket;
