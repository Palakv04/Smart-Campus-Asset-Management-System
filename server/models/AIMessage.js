import mongoose from 'mongoose';

const aiMessageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AIConversation',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    content: {
      type: String,
      required: true,
      maxlength: 10000,
    },
  },
  { timestamps: true }
);

// Compound index: load all messages in a conversation ordered by time
aiMessageSchema.index({ conversationId: 1, createdAt: 1 });

export const AIMessage = mongoose.model('AIMessage', aiMessageSchema);
