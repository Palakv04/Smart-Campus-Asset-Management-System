import { generateCampusAIChatReply, getGeminiConfig } from '../services/aiService.js';
import { ApiError } from '../utils/ApiError.js';

const MAX_MESSAGE_LENGTH = 2000;
const MAX_HISTORY_TURNS = 10;

/**
 * GET /api/ai/status
 * Returns AI configuration status (no sensitive data exposed).
 */
export async function getAIStatus(req, res, next) {
  try {
    const { configured, model } = getGeminiConfig();
    return res.json({
      configured,
      model: configured ? model : null,
      message: configured
        ? 'Gemini AI is configured and ready.'
        : 'Gemini AI is not configured. Set GEMINI_API_KEY on the server.',
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/ai/chat
 * Body: { message: string, history?: Array<{ role: 'user'|'assistant', content: string }> }
 * Requires authentication (all roles).
 */
export async function chatWithAI(req, res, next) {
  try {
    const { message, history } = req.body;

    // Input validation
    if (!message || typeof message !== 'string' || !message.trim()) {
      return next(new ApiError(400, 'Message is required and must be a non-empty string.'));
    }
    if (message.trim().length > MAX_MESSAGE_LENGTH) {
      return next(
        new ApiError(400, `Message exceeds maximum length of ${MAX_MESSAGE_LENGTH} characters.`)
      );
    }

    // Sanitize and limit conversation history
    let sanitizedHistory = [];
    if (Array.isArray(history)) {
      sanitizedHistory = history
        .slice(-MAX_HISTORY_TURNS * 2)
        .filter(
          (turn) =>
            turn &&
            typeof turn === 'object' &&
            (turn.role === 'user' || turn.role === 'assistant' || turn.role === 'model') &&
            typeof turn.content === 'string' &&
            turn.content.trim()
        )
        .map((turn) => ({
          role: turn.role,
          content: String(turn.content).slice(0, 4000),
        }));
    }

    // Call AI service (user is loaded from req.user by authenticateUser middleware)
    const result = await generateCampusAIChatReply({
      user: req.user,
      message: message.trim(),
      history: sanitizedHistory,
    });

    return res.json({
      success: true,
      reply: result.reply,
      model: result.model,
      roleScope: result.roleScope,
      departmentScope: result.departmentScope,
    });
  } catch (err) {
    return next(err);
  }
}
