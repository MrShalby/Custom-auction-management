import { io, Socket } from 'socket.io-client';

// The backend is hosted on http://localhost:5000
const SOCKET_URL = 'http://localhost:5000';

export const socket: Socket = io(SOCKET_URL, {
  autoConnect: true,
  transports: ['websocket', 'polling']
});

export default socket;
