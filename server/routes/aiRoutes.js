import { Router } from 'express';
import { chatWithAI, getAIStatus } from '../controllers/aiController.js';
import {
  createConversation,
  listConversations,
  getConversation,
  addMessage,
  deleteConversation,
} from '../controllers/aiHistoryController.js';
import { authenticateUser } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';

const router = Router();

// 10 AI requests per minute per IP
const aiChatLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 10,
  message: 'AI rate limit exceeded. Please wait a moment before sending another message.',
});

// All AI routes require authentication
router.use(authenticateUser);

// GET /api/ai/status — returns configured status and model name
router.get('/status', getAIStatus);

// POST /api/ai/chat — stateless single-turn chat
router.post('/chat', aiChatLimiter, chatWithAI);

// --- Persistent conversation history ---
// GET  /api/ai/conversations          — list own conversations
// POST /api/ai/conversations          — create new conversation
// GET  /api/ai/conversations/:id      — get conversation + messages
// POST /api/ai/conversations/:id/messages — send message, get AI reply, persist both
// DELETE /api/ai/conversations/:id    — delete conversation and all messages
router.get('/conversations', listConversations);
router.post('/conversations', createConversation);
router.get('/conversations/:id', getConversation);
router.post('/conversations/:id/messages', aiChatLimiter, addMessage);
router.delete('/conversations/:id', deleteConversation);

export default router;
