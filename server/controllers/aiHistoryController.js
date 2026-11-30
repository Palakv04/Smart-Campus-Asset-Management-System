import { AIConversation } from '../models/AIConversation.js';
import { AIMessage } from '../models/AIMessage.js';
import { generateCampusAIChatReply } from '../services/aiService.js';
import { ApiError } from '../utils/ApiError.js';

const PAGE_SIZE = 20;
const MAX_MESSAGE_LENGTH = 2000;
const MAX_HISTORY_TURNS = 10;

/** Verify that a conversation belongs to the authenticated user */
async function ownedConversation(conversationId, userId) {
  const convo = await AIConversation.findById(conversationId).lean();
  if (!convo) throw new ApiError(404, 'Conversation not found.');
  if (String(convo.userId) !== String(userId)) {
    throw new ApiError(403, 'Access denied: not your conversation.');
  }
  return convo;
}

/**
 * POST /api/ai/conversations
 * Create a new conversation (optionally with an initial title).
 */
export async function createConversation(req, res, next) {
  try {
    const { title } = req.body;
    const convo = await AIConversation.create({
      userId: req.user._id,
      title: title ? String(title).slice(0, 100) : 'New Conversation',
    });
    return res.status(201).json({ success: true, conversation: convo });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/ai/conversations
 * List own conversations, paginated, sorted by most recent activity.
 */
export async function listConversations(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const skip = (page - 1) * PAGE_SIZE;

    const [conversations, total] = await Promise.all([
      AIConversation.find({ userId: req.user._id })
        .sort({ lastMessageAt: -1 })
        .skip(skip)
        .limit(PAGE_SIZE)
        .lean(),
      AIConversation.countDocuments({ userId: req.user._id }),
    ]);

    return res.json({
      success: true,
      conversations,
      pagination: {
        page,
        pageSize: PAGE_SIZE,
        total,
        totalPages: Math.ceil(total / PAGE_SIZE),
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/ai/conversations/:id
 * Load a single conversation with its messages.
 */
export async function getConversation(req, res, next) {
  try {
    const convo = await ownedConversation(req.params.id, req.user._id);
    const messages = await AIMessage.find({ conversationId: convo._id })
      .sort({ createdAt: 1 })
      .lean();

    return res.json({ success: true, conversation: convo, messages });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/ai/conversations/:id/messages
 * Send a message, get AI reply, and persist both.
 * Body: { message: string }
 */
export async function addMessage(req, res, next) {
  try {
    const convo = await ownedConversation(req.params.id, req.user._id);
    const { message } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return next(new ApiError(400, 'Message is required.'));
    }
    if (message.trim().length > MAX_MESSAGE_LENGTH) {
      return next(new ApiError(400, `Message exceeds ${MAX_MESSAGE_LENGTH} characters.`));
    }

    // Load recent history for context
    const recentMessages = await AIMessage.find({ conversationId: convo._id })
      .sort({ createdAt: -1 })
      .limit(MAX_HISTORY_TURNS * 2)
      .lean();

    const history = recentMessages
      .reverse()
      .map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }));

    // Call Gemini
    const result = await generateCampusAIChatReply({
      user: req.user,
      message: message.trim(),
      history,
    });

    // Persist both messages atomically
    const userMsg = await AIMessage.create({
      conversationId: convo._id,
      userId: req.user._id,
      role: 'user',
      content: message.trim(),
    });

    const aiMsg = await AIMessage.create({
      conversationId: convo._id,
      userId: req.user._id,
      role: 'assistant',
      content: result.reply,
    });

    // Update conversation title (if default) and lastMessageAt
    const isDefaultTitle =
      convo.title === 'New Conversation' || convo.title.startsWith('New Conversation');
    const titleUpdate = isDefaultTitle
      ? { title: message.trim().slice(0, 60) + (message.trim().length > 60 ? '…' : '') }
      : {};

    await AIConversation.findByIdAndUpdate(convo._id, {
      ...titleUpdate,
      lastMessageAt: new Date(),
    });

    return res.json({
      success: true,
      userMessage: userMsg,
      aiMessage: aiMsg,
      model: result.model,
      roleScope: result.roleScope,
      departmentScope: result.departmentScope,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/ai/conversations/:id
 * Delete a conversation and all its messages.
 */
export async function deleteConversation(req, res, next) {
  try {
    const convo = await ownedConversation(req.params.id, req.user._id);
    await Promise.all([
      AIMessage.deleteMany({ conversationId: convo._id }),
      AIConversation.findByIdAndDelete(convo._id),
    ]);
    return res.json({ success: true, message: 'Conversation deleted.' });
  } catch (err) {
    return next(err);
  }
}
