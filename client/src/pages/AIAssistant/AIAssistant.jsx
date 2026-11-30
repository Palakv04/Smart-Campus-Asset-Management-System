import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppState } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { SUGGESTED_PROMPTS } from '../../utils/aiAssistantEngine';
import api from '../../services/api';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';

const INITIAL_SESSIONS = [
  {
    id: 'chat-1',
    title: 'New Campus Operations Session',
    time: 'Active now',
    messages: [],
  },
];

/**
 * Campus AI Assistant page recreated from ai_assistant.html, answering queries
 * directly from live AppContext datasets.
 */
export default function AIAssistant() {
  const {
    assets,
    assignments,
    displayScreens,
    currentUser,
  } = useAppState();
  const toast = useToast();

  const [sessions, setSessions] = useState(INITIAL_SESSIONS);
  const [activeSessionId, setActiveSessionId] = useState('chat-1');
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [lastFailedPrompt, setLastFailedPrompt] = useState('');
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [aiConfigured, setAiConfigured] = useState(null); // null=loading, true/false
  const [aiModel, setAiModel] = useState(null);

  const scrollAreaRef = useRef(null);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) || sessions[0],
    [sessions, activeSessionId]
  );

  // Check AI configuration status and load persistent conversations on mount
  useEffect(() => {
    api.get('/ai/status')
      .then((res) => {
        setAiConfigured(res.data?.configured ?? false);
        setAiModel(res.data?.model || null);
      })
      .catch(() => setAiConfigured(false));

    // Load persistent conversations from database
    api.get('/ai/conversations')
      .then((res) => {
        const convos = res.data?.conversations || [];
        if (convos.length > 0) {
          const formatted = convos.map((c) => ({
            id: c._id,
            title: c.title || 'Campus Inquiry',
            time: new Date(c.lastMessageAt || c.createdAt).toLocaleDateString([], {
              month: 'short',
              day: 'numeric',
            }),
            messages: [],
          }));
          setSessions(formatted);
          setActiveSessionId(formatted[0].id);

          // Fetch messages for the most recent conversation
          api.get(`/ai/conversations/${formatted[0].id}`).then((msgRes) => {
            const raw = msgRes.data?.messages || [];
            const msgs = raw.map((m) => ({
              id: m._id,
              role: m.role === 'assistant' ? 'ai' : 'user',
              text: m.content,
              time: new Date(m.createdAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              }),
            }));
            setSessions((prev) =>
              prev.map((s) => (s.id === formatted[0].id ? { ...s, messages: msgs } : s))
            );
          }).catch(() => {});
        }
      })
      .catch(() => {});
  }, []);

  const loadMessagesForSession = async (convoId) => {
    if (!convoId || convoId.startsWith('chat-')) return;
    try {
      const res = await api.get(`/ai/conversations/${convoId}`);
      const raw = res.data?.messages || [];
      const msgs = raw.map((m) => ({
        id: m._id,
        role: m.role === 'assistant' ? 'ai' : 'user',
        text: m.content,
        time: new Date(m.createdAt).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      }));
      setSessions((prev) =>
        prev.map((s) => (s.id === convoId ? { ...s, messages: msgs } : s))
      );
    } catch {
      // Non-blocking
    }
  };

  const quickStats = useMemo(() => {
    const totalAssets = assets.length;
    const maintenanceAssets = assets.filter((a) => a.status === 'Under Maintenance').length;
    const overdue = assignments.filter((a) => a.status === 'Overdue').length;
    const onlineScreens = displayScreens.filter((s) => s.status === 'Online').length;
    return {
      totalAssets,
      maintenanceAssets,
      overdue,
      screensLabel: `${onlineScreens} / ${displayScreens.length}`,
    };
  }, [assets, assignments, displayScreens]);

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [activeSession?.messages?.length, isLoading]);

  const formatTimeNow = () =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const handleStartNewChat = async () => {
    try {
      const res = await api.post('/ai/conversations', {
        title: `Campus Inquiry #${sessions.length + 1}`,
      });
      const convo = res.data?.conversation;
      if (convo) {
        const newSession = {
          id: convo._id,
          title: convo.title,
          time: 'Just now',
          messages: [],
        };
        setSessions((prev) => [newSession, ...prev]);
        setActiveSessionId(convo._id);
        setChatError('');
        setLastFailedPrompt('');
        return;
      }
    } catch {
      // Fall back to local session if offline or error
    }
    const newId = `chat-${Date.now()}`;
    const newSession = {
      id: newId,
      title: `Campus Inquiry #${sessions.length + 1}`,
      time: 'Just now',
      messages: [],
    };
    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newId);
    setChatError('');
    setLastFailedPrompt('');
  };

  const handleClearChat = async () => {
    const targetId = activeSession.id;
    if (targetId && !targetId.startsWith('chat-')) {
      try {
        await api.delete(`/ai/conversations/${targetId}`);
      } catch {
        // Non-blocking
      }
    }
    const remaining = sessions.filter((s) => s.id !== targetId);
    setClearConfirmOpen(false);
    toast.success('Conversation removed.');

    if (remaining.length > 0) {
      setSessions(remaining);
      setActiveSessionId(remaining[0].id);
      loadMessagesForSession(remaining[0].id);
    } else {
      setSessions([]);
      handleStartNewChat();
    }
    setChatError('');
    setLastFailedPrompt('');
  };

  const handleSendPrompt = async (rawText) => {
    if (isLoading) return;
    const clean = String(rawText || '').trim();
    if (!clean) {
      setChatError('Please enter a question before sending.');
      return;
    }
    if (clean.length > 2000) {
      setChatError('Message is too long. Please keep it under 2000 characters.');
      return;
    }

    setChatError('');
    setLastFailedPrompt('');
    const nowTime = formatTimeNow();
    let targetSessionId = activeSession.id;

    // Build history array from existing messages in this session
    const history = activeSession.messages
      .slice(-20)
      .map((m) => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.text,
      }));

    // If active session is a local temporary id, create real conversation in DB
    if (!targetSessionId || targetSessionId.startsWith('chat-')) {
      try {
        const createRes = await api.post('/ai/conversations', {
          title: clean.length > 32 ? `${clean.slice(0, 32)}...` : clean,
        });
        if (createRes.data?.conversation?._id) {
          const newConvoId = createRes.data.conversation._id;
          targetSessionId = newConvoId;
          setActiveSessionId(newConvoId);
          setSessions((prev) =>
            prev.map((s) =>
              s.id === activeSession.id
                ? { ...s, id: newConvoId, title: createRes.data.conversation.title }
                : s
            )
          );
        }
      } catch {
        // Continue with local ID if conversation creation fails
      }
    }

    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== targetSessionId) return s;
        const shouldRename =
          s.messages.length === 0 &&
          (s.title.startsWith('New Campus') || s.title.startsWith('Campus Inquiry'));
        return {
          ...s,
          title: shouldRename ? (clean.length > 32 ? `${clean.slice(0, 32)}...` : clean) : s.title,
          time: 'Just now',
          messages: [
            ...s.messages,
            { id: `msg-${Date.now()}-u`, role: 'user', text: clean, time: nowTime },
          ],
        };
      })
    );

    setInputValue('');
    setIsLoading(true);

    try {
      let reply = '';
      if (targetSessionId && !targetSessionId.startsWith('chat-')) {
        // Persistent message endpoint
        const res = await api.post(`/ai/conversations/${targetSessionId}/messages`, {
          message: clean,
        });
        reply = res.data?.aiMessage?.content || 'No response received.';
      } else {
        // Stateless fallback
        const res = await api.post('/ai/chat', { message: clean, history });
        reply = res.data?.reply || 'No response received.';
      }

      setSessions((prev) =>
        prev.map((s) =>
          s.id === targetSessionId
            ? {
                ...s,
                messages: [
                  ...s.messages,
                  {
                    id: `msg-${Date.now()}-a`,
                    role: 'ai',
                    text: reply,
                    time: formatTimeNow(),
                  },
                ],
              }
            : s
        )
      );
    } catch (err) {
      const status = err?.response?.status;
      let errorMsg = 'Unable to get a response. Please retry.';

      if (status === 503) {
        errorMsg =
          'Gemini AI is not configured on the server. Contact your administrator to set GEMINI_API_KEY.';
      } else if (status === 429) {
        errorMsg = 'Rate limit reached. Please wait a moment before sending another message.';
      } else if (status === 504) {
        errorMsg = 'Gemini AI request timed out. Please try again.';
      } else if (status === 502) {
        errorMsg = 'Unable to reach Gemini AI service right now. Please try again.';
      } else if (status === 400) {
        errorMsg = err?.response?.data?.message || 'Invalid message. Please check your input.';
      } else if (status === 401) {
        errorMsg = 'Session expired. Please log in again.';
      } else if (err?.message) {
        errorMsg = err.message;
      }

      setChatError(errorMsg);
      setLastFailedPrompt(clean);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyReply = async (text) => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      toast.success('Copied response to clipboard.');
    } catch {
      toast.error('Clipboard permission unavailable.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 font-body text-body-sm text-light-on-surface-variant mb-1"
          >
            <Link to="/" className="hover:text-light-primary transition-colors">
              Dashboard
            </Link>
            <span>/</span>
            <span className="text-light-on-surface font-medium">AI Assistant</span>
          </nav>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Campus AI Assistant
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
            Intelligent operational assistant connected to live campus inventory, maintenance, notices, and screens.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={!activeSession || activeSession.messages.length === 0}
            onClick={() => setClearConfirmOpen(true)}
            className="h-9 px-3.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low disabled:opacity-40 inline-flex items-center gap-1.5 font-label text-label-lg text-light-on-surface transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              delete_sweep
            </span>
            <span>Clear Chat</span>
          </button>
          <button
            type="button"
            onClick={handleStartNewChat}
            className="h-9 px-4 rounded-md bg-light-primary hover:bg-light-primary/90 text-light-on-primary inline-flex items-center gap-1.5 font-label text-label-lg transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add_comment
            </span>
            <span>New Chat</span>
          </button>
        </div>
      </div>

      {/* 2-Column Chat & History Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-5 items-start">
        {/* Left Sidebar */}
        <aside className="xl:col-span-1 space-y-4">
          {/* Quick Campus Stats */}
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-title text-title-sm text-light-on-surface">
                Quick Campus Stats
              </h2>
              <span className="material-symbols-outlined text-[18px] text-light-primary">
                insights
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded bg-light-surface-container-low border border-light-outline-variant">
                <p className="font-label text-label-sm text-light-on-surface-variant truncate">
                  Total Assets
                </p>
                <p className="font-title text-title-md text-light-on-surface tabular-nums">
                  {quickStats.totalAssets}
                </p>
              </div>
              <div className="p-2.5 rounded bg-light-surface-container-low border border-light-outline-variant">
                <p className="font-label text-label-sm text-light-on-surface-variant truncate">
                  Maintenance
                </p>
                <p className="font-title text-title-md text-warning tabular-nums">
                  {quickStats.maintenanceAssets}
                </p>
              </div>
              <div className="p-2.5 rounded bg-light-surface-container-low border border-light-outline-variant">
                <p className="font-label text-label-sm text-light-on-surface-variant truncate">
                  Overdue
                </p>
                <p className="font-title text-title-md text-light-error tabular-nums">
                  {quickStats.overdue}
                </p>
              </div>
              <div className="p-2.5 rounded bg-light-surface-container-low border border-light-outline-variant">
                <p className="font-label text-label-sm text-light-on-surface-variant truncate">
                  Live Screens
                </p>
                <p className="font-title text-title-md text-success tabular-nums">
                  {quickStats.screensLabel}
                </p>
              </div>
            </div>
          </div>

          {/* Recent Conversations */}
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-title text-title-sm text-light-on-surface">
                Recent Conversations
              </h2>
              <span className="material-symbols-outlined text-[18px] text-light-on-surface-variant">
                forum
              </span>
            </div>
            <div className="space-y-1.5">
              {sessions.map((s) => {
                const isActive = s.id === activeSession.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setActiveSessionId(s.id);
                      loadMessagesForSession(s.id);
                      setChatError('');
                    }}
                    className={`w-full text-left p-2.5 rounded-md border transition-colors ${
                      isActive
                        ? 'bg-light-primary-container/30 border-light-primary/40 text-light-on-surface'
                        : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container'
                    }`}
                  >
                    <p className="font-label text-label-md truncate">{s.title}</p>
                    <p className="font-label text-label-sm text-light-on-surface-variant mt-0.5">
                      {s.time}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Main Chat Container */}
        <section className="xl:col-span-3 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-xs flex flex-col overflow-hidden min-h-[600px] max-h-[760px]">
          {/* Chat Header */}
          <div className="px-5 py-3.5 border-b border-light-outline-variant bg-light-surface-container-low flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  smart_toy
                </span>
              </div>
              <div>
                <p className="font-title text-title-sm text-light-on-surface">
                  {activeSession.title}
                </p>
                <p className="font-label text-label-sm text-light-on-surface-variant">
                  {aiConfigured === null
                    ? 'Connecting to Gemini AI…'
                    : aiConfigured
                    ? 'Powered by Gemini AI · Live Campus Data'
                    : 'Gemini AI not configured — contact administrator'}
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full ${
                aiConfigured
                  ? 'bg-info-container text-on-info-container'
                  : 'bg-light-error-container text-light-on-error-container'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${aiConfigured ? 'bg-info' : 'bg-light-error'}`}
                aria-hidden="true"
              />
              <span className="font-label text-label-sm">
                {aiConfigured === null ? 'Checking…' : aiConfigured ? 'AI Ready' : 'AI Not Configured'}
              </span>
            </span>
          </div>

          {/* Scrollable Messages & Welcome Screen */}
          <div ref={scrollAreaRef} className="flex-1 p-5 overflow-y-auto space-y-4">
            {activeSession.messages.length === 0 && (
              <div className="space-y-5 py-2">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                      smart_toy
                    </span>
                  </div>
                  <div className="p-4 rounded-lg bg-light-surface-container-low border border-light-outline-variant max-w-2xl">
                    <h2 className="font-title text-title-md text-light-on-surface">
                      Hello, {currentUser.name}! How can I help you manage your campus today?
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                      Ask about available assets, maintenance tickets, overdue returns, department distributions, notices, or display screens.
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                    Suggested Questions
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {SUGGESTED_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => handleSendPrompt(prompt)}
                        className="text-left p-3 rounded-md bg-light-surface-container-low border border-light-outline-variant hover:border-light-primary/50 hover:bg-light-primary-container/20 transition-colors font-label text-label-md text-light-on-surface"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeSession.messages.map((m) =>
              m.role === 'user' ? (
                <div key={m.id} className="flex items-start justify-end gap-3">
                  <div className="max-w-xl flex flex-col items-end gap-1">
                    <div className="px-4 py-3 rounded-lg bg-light-primary text-light-on-primary shadow-xs">
                      <p className="font-body text-body-sm whitespace-pre-line">{m.text}</p>
                    </div>
                    <span className="font-label text-label-sm text-light-outline">
                      {currentUser.name} · {m.time}
                    </span>
                  </div>
                </div>
              ) : (
                <div key={m.id} className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                      smart_toy
                    </span>
                  </div>
                  <div className="max-w-2xl flex flex-col items-start gap-1">
                    <div className="px-4 py-3 rounded-lg bg-light-surface-container-low border border-light-outline-variant text-light-on-surface">
                      <p className="font-body text-body-sm whitespace-pre-line">{m.text}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-label text-label-sm text-light-outline">
                        Campus AI · {m.time}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyReply(m.text)}
                        className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary hover:underline"
                      >
                        <span className="material-symbols-outlined text-[14px]">content_copy</span>
                        <span>Copy</span>
                      </button>
                    </div>
                  </div>
                </div>
              )
            )}

            {isLoading && (
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                    smart_toy
                  </span>
                </div>
                <div className="px-4 py-3 rounded-lg bg-light-surface-container-low border border-light-outline-variant flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-light-primary animate-bounce" />
                  <span className="w-2 h-2 rounded-full bg-light-primary animate-bounce" />
                  <span className="w-2 h-2 rounded-full bg-light-primary animate-bounce" />
                  <span className="font-body text-body-sm text-light-on-surface-variant ml-1">
                    Analyzing live campus records...
                  </span>
                </div>
              </div>
            )}

            {chatError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-md bg-light-error-container text-light-on-error-container border border-light-error/25"
              >
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">error</span>
                  <p className="font-body text-body-sm">{chatError}</p>
                </div>
                <div className="flex items-center gap-2">
                  {lastFailedPrompt && (
                    <button
                      type="button"
                      onClick={() => handleSendPrompt(lastFailedPrompt)}
                      className="px-2.5 py-1 rounded bg-light-error text-light-on-error font-label text-label-sm"
                    >
                      Retry
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setChatError('')}
                    aria-label="Dismiss error"
                    className="p-1 rounded hover:bg-light-on-error-container/10"
                  >
                    <span className="material-symbols-outlined text-[16px]">close</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendPrompt(inputValue);
            }}
            className="p-4 border-t border-light-outline-variant bg-light-surface-container-low flex items-end gap-3"
          >
            <div className="flex-1">
              <label htmlFor="chat-input" className="sr-only">
                Ask Campus AI Assistant
              </label>
              <textarea
                id="chat-input"
                rows={1}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendPrompt(inputValue);
                  }
                }}
                placeholder="Ask about assets, maintenance, overdue returns, notices, or screens... (Enter to send)"
                className="w-full px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-sm text-light-on-surface placeholder:text-light-outline focus:outline-none focus:ring-2 focus:ring-light-primary resize-none"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="h-10 px-4 rounded-md bg-light-primary hover:bg-light-primary/90 text-light-on-primary disabled:opacity-50 inline-flex items-center gap-1.5 font-label text-label-lg shrink-0 transition-colors"
            >
              <span>Send</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                send
              </span>
            </button>
          </form>
        </section>
      </div>

      {/* Clear Chat Confirmation */}
      <ConfirmationDialog
        isOpen={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={handleClearChat}
        title="Clear Conversation"
        message="Clear all messages in the current chat session? You can still switch to other saved sessions."
        confirmLabel="Clear Chat"
        variant="danger"
      />
    </div>
  );
}
