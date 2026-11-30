import { parseCookies, ACCESS_COOKIE_NAME } from '../utils/cookies.js';
import { verifyAccessToken } from '../services/tokenService.js';
import { isTokenRevoked } from '../services/tokenService.js';
import { User } from '../models/User.js';

/**
 * Socket.IO middleware that authenticates every connection using the
 * same JWT/session logic as the HTTP authenticateUser middleware.
 *
 * Token resolution order:
 *   1. socket.handshake.auth.token (Bearer token sent by socketService.js)
 *   2. Cookie header (accessToken cookie)
 */
export async function socketAuthMiddleware(socket, next) {
  try {
    // 1. Try auth token from handshake
    let token = socket.handshake.auth?.token || null;

    // 2. Fall back to cookie
    if (!token) {
      const rawCookies = socket.handshake.headers?.cookie || '';
      const cookies = parseCookies({ headers: { cookie: rawCookies } });
      token = cookies[ACCESS_COOKIE_NAME] || null;
    }

    if (!token) {
      return next(new Error('Authentication required'));
    }

    const decoded = verifyAccessToken(token);
    const revoked = await isTokenRevoked(decoded.jti);
    if (revoked) {
      return next(new Error('Authentication token has been revoked'));
    }

    const user = await User.findById(decoded.sub).select('_id name role department status').lean();
    if (!user) {
      return next(new Error('User not found'));
    }
    if (user.status !== 'Active') {
      return next(new Error('Account is not active'));
    }

    // Attach user to the socket for use in connection handler
    socket.user = user;
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new Error('Authentication token expired'));
    }
    return next(new Error('Invalid authentication token'));
  }
}
