import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppState } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import {
  SUGGESTED_PROMPTS,
  generateCampusAssistantReply,
} from '../../utils/aiAssistantEngine';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';

const INITIAL_SESSIONS = [
  {
    id: 'chat-1',
    title: 'New Campus Operations Session',
    time: 'Active now',
    messages: [],
  },
  {
    id: 'chat-2',
    title: 'Overdue Returns Check',
    time: 'Today, 09:15 AM',
    messages: [
      {
        id: 'm-1',
        role: 'user',
        text: 'Show overdue asset returns.',
        time: '09:15 AM',
      },
      {
        id: 'm-2',
        role: 'ai',
        text: 'There are 2 overdue asset return(s) right now:\n• ASN-500: Epson Projector (AST-2039) — Assigned to ECE Seminar Hall (ECE), expected 2026-11-18\n• ASN-496: CAD Workstation (AST-2031) — Assigned to Prof. Sanjay Patil (ME), expected 2026-11-15',
        time: '09:15 AM',
      },
    ],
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
    maintenanceRequests,
    notices,
    displayScreens,
    notifications,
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

  const scrollAreaRef = useRef(null);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) || sessions[0],
    [sessions, activeSessionId]
  );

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

  const handleStartNewChat = () => {
    const newId = `chat-${sessions.length + 1}`;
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

  const handleClearChat = () => {
    setSessions((prev) =>
      prev.map((s) => (s.id === activeSession.id ? { ...s, messages: [] } : s))
    );
    setChatError('');
    setLastFailedPrompt('');
    setClearConfirmOpen(false);
    toast.success('Conversation cleared.');
  };

  const handleSendPrompt = (rawText) => {
    if (isLoading) return;
    const clean = String(rawText || '').trim();
    if (!clean) {
      setChatError('Please enter a question before sending.');
      return;
    }

    setChatError('');
    setLastFailedPrompt('');
    const nowTime = formatTimeNow();
    const targetSessionId = activeSession.id;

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

    setTimeout(() => {
      try {
        const reply = generateCampusAssistantReply(clean, {
          assets,
          assignments,
          maintenanceRequests,
          notices,
          displayScreens,
          notifications,
        });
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
        setChatError(err.message || 'Unable to generate response. Please retry.');
        setLastFailedPrompt(clean);
      } finally {
        setIsLoading(false);
      }
    }, 350);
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
                  Connected to Live AppContext Campus State
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-info-container text-on-info-container">
              <span className="w-2 h-2 rounded-full bg-info" aria-hidden="true" />
              <span className="font-label text-label-sm">Assistant Ready</span>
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
