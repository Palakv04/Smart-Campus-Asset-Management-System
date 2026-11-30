import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAppState } from '../../context/AppContext';
import StatusBadge from '../common/StatusBadge';

/**
 * Compact AI Campus Assistant widget embedded in the Dashboard,
 * wired to the real Gemini-backed /api/ai/chat endpoint.
 */
export default function AiAssistantWidget() {
  const { currentUser } = useAppState();
  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [aiConfigured, setAiConfigured] = useState(null);
  const threadRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get('/ai/status')
      .then((res) => setAiConfigured(res.data?.configured ?? false))
      .catch(() => setAiConfigured(false));
  }, []);

  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const sendMessage = async (text) => {
    const clean = text.trim();
    if (!clean || isLoading) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      sender: currentUser?.name || 'You',
      isUser: true,
      text: clean,
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const res = await api.post('/ai/chat', {
        message: clean,
        conversationId: conversationId || undefined,
      });

      const replyText = res.data?.reply;
      if (res.data?.conversationId) {
        setConversationId(res.data.conversationId);
      }

      if (!replyText) {
        throw new Error('AI service returned an empty response.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'AI Assistant',
          isUser: false,
          text: replyText,
        },
      ]);
    } catch (err) {
      const errMsg =
        err.response?.data?.message ||
        err.message ||
        'Unable to reach the AI assistant right now. Please try again.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'AI Assistant',
          isUser: false,
          isError: true,
          text: errMsg,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;
    const text = prompt;
    setPrompt('');
    sendMessage(text);
  };

  return (
    <article className="xl:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant/90 rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-200 ease-out flex flex-col justify-between gap-4">
      <header className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
        <button
          type="button"
          onClick={() => navigate('/ai-assistant')}
          className="flex items-center gap-2.5 text-left group"
          title="Open full Campus AI Assistant"
        >
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-light-on-primary shadow-md shadow-blue-600/25 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
              smart_toy
            </span>
          </div>
          <div>
            <h3 className="font-title text-title-md text-light-on-surface group-hover:text-light-primary transition-colors">
              AI Campus Assistant
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Live Gemini-powered campus queries
            </p>
          </div>
        </button>
        <StatusBadge
          label={aiConfigured === false ? 'Offline' : aiConfigured === true ? 'Gemini Live' : 'Checking'}
          tone={aiConfigured === false ? 'warning' : 'success'}
        />
      </header>

      {/* Conversation Thread */}
      <div
        ref={threadRef}
        className="flex-1 flex flex-col gap-3 overflow-y-auto max-h-64 min-h-[160px] p-3 rounded-lg bg-light-surface-container-low/70 border border-light-outline-variant/60"
      >
        {messages.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-6 px-3 gap-1.5">
            <span className="material-symbols-outlined text-[28px] text-light-primary/70" aria-hidden="true">
              auto_awesome
            </span>
            <p className="font-title text-title-sm text-light-on-surface">
              Ask about live SRIT campus data
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Answers are generated from authorized MongoDB records in your scope.
            </p>
          </div>
        ) : (
          messages.map((msg) =>
            msg.isUser ? (
              <div key={msg.id} className="flex flex-col items-end gap-1">
                <span className="font-label text-label-sm text-light-outline">{msg.sender}</span>
                <div className="px-3.5 py-2.5 rounded-xl rounded-tr-sm bg-gradient-to-r from-blue-600 to-indigo-600 text-light-on-primary max-w-[90%] shadow-sm">
                  <p className="font-body text-body-sm text-balance">{msg.text}</p>
                </div>
              </div>
            ) : (
              <div key={msg.id} className="flex flex-col items-start gap-1">
                <span className="font-label text-label-sm text-light-primary">AI Assistant</span>
                <div
                  className={`px-3.5 py-2.5 rounded-xl rounded-tl-sm border max-w-[95%] shadow-xs ${
                    msg.isError
                      ? 'bg-light-error-container/30 border-light-error/40 text-light-error'
                      : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface'
                  }`}
                >
                  <p className="font-body text-body-sm whitespace-pre-line">{msg.text}</p>
                </div>
              </div>
            )
          )
        )}
        {isLoading ? (
          <div className="flex items-center gap-2 text-light-on-surface-variant text-body-sm px-2">
            <span className="w-2 h-2 rounded-full bg-light-primary animate-bounce" />
            <span>Querying live campus context...</span>
          </div>
        ) : null}
      </div>

      {/* Quick Suggestions & Compact Prompt Input */}
      <div className="pt-2 border-t border-light-outline-variant flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {['Pending repairs?', 'Active notices?', 'Asset summary?'].map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={isLoading}
              onClick={() => sendMessage(chip)}
              className="px-2.5 py-1 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant hover:border-light-primary hover:bg-light-primary-container/40 hover:text-light-primary disabled:opacity-50 transition-colors duration-state-change ease-state-change"
            >
              <span className="font-label text-label-sm">{chip}</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={isLoading}
            aria-label="Ask AI Campus Assistant"
            placeholder="Ask about assets, labs, or notices..."
            className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-light-surface-container-low border border-light-outline-variant text-body-sm font-body text-light-on-surface placeholder:text-light-outline focus:outline-none focus:bg-light-surface-container-lowest focus:ring-2 focus:ring-light-primary/30 focus:border-light-primary disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isLoading || !prompt.trim()}
            aria-label="Send query"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 text-light-on-primary shadow-sm hover:shadow-md disabled:opacity-50 transition-all duration-state-change ease-state-change shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              send
            </span>
          </button>
        </form>
      </div>
    </article>
  );
}
