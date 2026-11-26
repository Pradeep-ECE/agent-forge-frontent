import { useEffect, useRef, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Bot,
  Send,
  RotateCcw,
  Wrench,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronRight,
  Sparkles,
  Clock,
  History,
  MessageSquare,
  Trash2,
} from "lucide-react";
import api from "../api/client";
import ConfirmModal from "../components/ConfirmModal";
import Toast from "../components/Toast";

function ToolTraceCard({ trace }) {
  const [expanded, setExpanded] = useState(false);
  const isOk = trace.ok !== false && trace.status !== "error";

  return (
    <div className="bg-slate-950/90 border border-slate-800 rounded-lg text-xs overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full px-3 py-2 flex items-center justify-between gap-2 hover:bg-slate-900/80 transition cursor-pointer"
      >
        <div className="flex items-center gap-2">
          {isOk ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          ) : (
            <XCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
          )}
          <span className="font-mono font-semibold text-amber-300">{trace.toolName}</span>
          {typeof trace.durationMs === "number" && (
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
              <Clock className="w-3 h-3" /> {trace.durationMs}ms
            </span>
          )}
        </div>
        {expanded ? (
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        )}
      </button>

      {expanded && (
        <div className="px-3 py-2.5 border-t border-slate-800 space-y-2 bg-slate-950">
          {trace.args && (
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">Input Arguments</p>
              <pre className="text-[11px] text-slate-300 bg-slate-900 p-2 rounded overflow-x-auto">
                {JSON.stringify(trace.args, null, 2)}
              </pre>
            </div>
          )}
          <div>
            <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">Tool Output</p>
            <pre className="text-[11px] text-emerald-300 bg-slate-900 p-2 rounded overflow-x-auto max-h-48">
              {JSON.stringify(trace.result ?? trace.error ?? {}, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

function MarkdownMessage({ content }) {
  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-slate-100">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="text-lg font-bold text-white mt-3 mb-1.5 border-b border-slate-700 pb-1">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-base font-bold text-indigo-300 mt-3 mb-1">{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-sm font-semibold text-indigo-300 mt-2.5 mb-1">{children}</h3>
          ),
          p: ({ children }) => <p className="leading-relaxed text-slate-100">{children}</p>,
          strong: ({ children }) => (
            <strong className="font-semibold text-white">{children}</strong>
          ),
          ul: ({ children }) => (
            <ul className="list-disc pl-5 space-y-1.5 text-slate-200">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-5 space-y-1.5 text-slate-200">{children}</ol>
          ),
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          code: ({ inline, children }) =>
            inline ? (
              <code className="px-1.5 py-0.5 rounded bg-slate-950 text-amber-300 font-mono text-xs">
                {children}
              </code>
            ) : (
              <pre className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-emerald-300 overflow-x-auto my-2">
                <code>{children}</code>
              </pre>
            ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-indigo-500 pl-3 italic text-slate-300 my-2">
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto my-2 rounded-lg border border-slate-700">
              <table className="w-full text-xs text-left border-collapse">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="bg-slate-900 px-3 py-2 font-semibold text-slate-200 border-b border-slate-700">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-3 py-2 border-b border-slate-800 text-slate-300">{children}</td>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="text-indigo-400 underline hover:text-indigo-300"
            >
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

export default function PlaygroundPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [agents, setAgents] = useState([]);
  const [selectedAgentId, setSelectedAgentId] = useState(searchParams.get("agentId") || "");
  const [sessions, setSessions] = useState([]);
  const [sessionId, setSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingAgents, setLoadingAgents] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Custom Confirm Modal & Toast state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);

  const bottomRef = useRef(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadSessions = async () => {
    try {
      const res = await api.get("/chat/sessions");
      setSessions(res.data.data || []);
    } catch (err) {
      console.error("Failed to load sessions:", err);
    }
  };

  useEffect(() => {
    Promise.all([api.get("/agents"), loadSessions()])
      .then(([agentsRes]) => {
        const list = agentsRes.data.data || [];
        setAgents(list);
        const paramId = searchParams.get("agentId");
        if (paramId && list.some((a) => a.id === paramId)) {
          setSelectedAgentId(paramId);
        } else if (list.length > 0) {
          setSelectedAgentId(list[0].id);
        }
      })
      .catch(console.error)
      .finally(() => setLoadingAgents(false));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const handleSelectSession = async (id) => {
    setSessionId(id);
    setLoadingHistory(true);
    try {
      const res = await api.get(`/chat/${id}/history`);
      const payload = res.data?.data ?? res.data;
      const hist = Array.isArray(payload)
        ? payload
        : payload?.messages || payload?.history || [];

      setMessages(
        hist.map((m) => {
          const extractedText =
            typeof m.content === "string"
              ? m.content
              : Array.isArray(m.content)
              ? m.content.map((p) => p.text || "").join("\n")
              : m.message || m.text || m.parts?.map((p) => p.text || "").join("\n") || "";

          return {
            role: m.role === "assistant" ? "model" : m.role,
            content: extractedText,
            toolExecutions: m.toolExecutions || m.tool_executions || [],
          };
        })
      );
    } catch (err) {
      showToast("Failed to load session history", "error");
    } finally {
      setLoadingHistory(false);
    }
  };

  const confirmDeleteSession = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/chat/${deleteTarget.id}`);
      if (sessionId === deleteTarget.id) {
        setSessionId(null);
        setMessages([]);
      }
      setDeleteTarget(null);
      await loadSessions();
      showToast("Conversation deleted");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to delete session", "error");
    } finally {
      setDeleting(false);
    }
  };

  const handleAgentChange = (newId) => {
    setSelectedAgentId(newId);
    setSearchParams({ agentId: newId });
    setSessionId(null);
    setMessages([]);
  };

  const handleNewSession = () => {
    setSessionId(null);
    setMessages([]);
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || !selectedAgentId || sending) return;

    const userMsg = { role: "user", content: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      const payload = { message: trimmed };
      if (sessionId) payload.sessionId = sessionId;

      const res = await api.post(`/agents/${selectedAgentId}/chat`, payload);
      const data = res.data.data;

      if (data.sessionId) {
        setSessionId(data.sessionId);
        loadSessions();
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          content: data.response,
          toolExecutions: data.toolExecutions || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "error",
          content:
            err.response?.data?.message ||
            err.response?.data?.error ||
            "Agent execution failed. Check backend console.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const currentAgent = agents.find((a) => a.id === selectedAgentId);

  if (loadingAgents) {
    return <p className="text-sm text-slate-400">Loading playground...</p>;
  }

  if (agents.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center">
        <Bot className="w-10 h-10 text-indigo-400 mx-auto mb-3" />
        <h2 className="text-lg font-bold">No Agents Available</h2>
        <p className="text-sm text-slate-400 mt-1 mb-4">
          Create an agent first before testing in the playground.
        </p>
        <Link
          to="/agents"
          className="inline-block px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-lg"
        >
          Go to My Agents
        </Link>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-4rem)] flex bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
      {/* Left Sessions Sidebar */}
      <div className="w-64 border-r border-slate-800 bg-slate-950/60 flex flex-col shrink-0">
        <div className="p-3.5 border-b border-slate-800 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <History className="w-3.5 h-3.5 text-indigo-400" /> Past Sessions
          </span>
          <button
            onClick={handleNewSession}
            title="New Chat Session"
            className="p-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-400 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {sessions.length === 0 ? (
            <p className="text-xs text-slate-500 p-3 text-center">No saved sessions yet.</p>
          ) : (
            sessions.map((sess) => {
              const active = sess.id === sessionId;
              return (
                <div
                  key={sess.id}
                  onClick={() => handleSelectSession(sess.id)}
                  className={`group w-full text-left px-3 py-2.5 rounded-lg text-xs transition flex items-start justify-between gap-2 cursor-pointer ${
                    active
                      ? "bg-indigo-600/20 border border-indigo-500/30 text-indigo-300"
                      : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
                  }`}
                >
                  <div className="flex items-start gap-2 min-w-0">
                    <MessageSquare className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <span className="line-clamp-1 block font-medium">
                        {sess.title || "New Conversation"}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">
                        {sess.id.slice(0, 8)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTarget(sess);
                    }}
                    title="Delete session"
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-500/20 text-slate-500 hover:text-red-400 transition cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Main Chat Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/95 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-indigo-600/20 text-indigo-400">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <select
                value={selectedAgentId}
                onChange={(e) => handleAgentChange(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-100 focus:outline-none focus:border-indigo-500"
              >
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.model})
                  </option>
                ))}
              </select>
              {sessionId && (
                <span className="ml-3 text-[11px] font-mono text-slate-500">
                  session: {sessionId.slice(0, 8)}...
                </span>
              )}
            </div>
          </div>

          <button
            onClick={handleNewSession}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> New Session
          </button>
        </div>

        {/* Chat Messages Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {loadingHistory ? (
            <p className="text-xs text-slate-400 text-center">Loading conversation history...</p>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
              <Sparkles className="w-9 h-9 text-indigo-400 mb-3" />
              <h3 className="text-base font-semibold text-slate-100">
                Chat with {currentAgent?.name}
              </h3>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                {currentAgent?.description || currentAgent?.systemPrompt}
              </p>
              <p className="text-[11px] text-slate-500 mt-4">
                Select a past session from the left or start a new conversation below.
              </p>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                {msg.role === "user" ? (
                  <div className="max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap bg-indigo-600 text-white">
                    {msg.content}
                  </div>
                ) : msg.role === "error" ? (
                  <div className="max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed bg-red-500/10 border border-red-500/30 text-red-300">
                    {msg.content}
                  </div>
                ) : (
                  <div className="max-w-2xl rounded-2xl px-5 py-4 bg-slate-800/90 border border-slate-700/70">
                    <MarkdownMessage content={msg.content} />
                  </div>
                )}

                {msg.toolExecutions && msg.toolExecutions.length > 0 && (
                  <div className="mt-2 w-full max-w-2xl space-y-1.5">
                    <p className="text-[11px] text-slate-400 flex items-center gap-1 px-1">
                      <Wrench className="w-3 h-3 text-amber-400" />
                      {msg.toolExecutions.length} tool execution(s)
                    </p>
                    {msg.toolExecutions.map((trace, tIdx) => (
                      <ToolTraceCard key={tIdx} trace={trace} />
                    ))}
                  </div>
                )}
              </div>
            ))
          )}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping" />
              Agent is reasoning & executing tools...
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Composer */}
        <form
          onSubmit={handleSend}
          className="p-4 border-t border-slate-800 bg-slate-950/70 flex items-end gap-3"
        >
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message your agent... (Enter to send, Shift+Enter for new line)"
            className="flex-1 resize-none bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={!input.trim() || sending}
            className="px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium text-sm flex items-center gap-1.5 transition cursor-pointer"
          >
            <Send className="w-4 h-4" /> Send
          </button>
        </form>
      </div>

      {/* Custom Delete Confirmation Modal & Toast */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Conversation?"
        message={`This will permanently remove "${
          deleteTarget?.title || "New Conversation"
        }" and all its messages.`}
        confirmLabel="Delete Session"
        loading={deleting}
        onConfirm={confirmDeleteSession}
        onCancel={() => setDeleteTarget(null)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}