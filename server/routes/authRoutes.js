import { Router } from 'express';
import { changePassword, getMe, login, logout, refresh, register, updateMe } from '../controllers/authController.js';
import { authenticateUser } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';

const router = Router();

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many authentication requests from this IP. Please try again later.',
});

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/logout', logout);
router.get('/me', authenticateUser, getMe);
router.patch('/me', authenticateUser, updateMe);
router.post('/change-password', authenticateUser, changePassword);
router.post('/refresh', authLimiter, refresh);

export default router;
