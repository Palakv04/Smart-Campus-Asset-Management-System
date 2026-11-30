import { io } from 'socket.io-client';

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  (import.meta.env.VITE_API_BASE_URL
    ? import.meta.env.VITE_API_BASE_URL.replace(/\/api\/?$/, '')
    : 'http://localhost:5000');

let socket = null;

/**
 * Connect to the Socket.IO server with the user's access token.
 * Safe to call multiple times — only creates one connection.
 */
export function connectSocket(token) {
  if (socket && socket.connected) return socket;
  if (socket) {
    socket.disconnect();
    socket = null;
  }

  socket = io(SOCKET_URL, {
    auth: { token },
    withCredentials: true,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 2000,
    transports: ['websocket', 'polling'],
  });

  socket.on('connect_error', (err) => {
    // Silently log auth errors; UI handles reconnect
    if (import.meta.env.DEV) {
      console.warn('[Socket] Connection error:', err.message);
    }
  });

  return socket;
}

/**
 * Disconnect and clean up the socket.
 */
export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

/**
 * Subscribe to a socket event.
 * Returns an unsubscribe function.
 */
export function onSocketEvent(event, callback) {
  if (!socket) return () => {};
  socket.on(event, callback);
  return () => {
    if (socket) socket.off(event, callback);
  };
}

/**
 * Remove a specific listener from a socket event.
 */
export function offSocketEvent(event, callback) {
  if (socket) socket.off(event, callback);
}

/**
 * Returns the current socket instance (or null if not connected).
 */
export function getSocket() {
  return socket;
}
