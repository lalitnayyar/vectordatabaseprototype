import { useState, useRef, useEffect } from "react";
import {
  MessageSquare,
  Send,
  FileSearch,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { chatQuery, type ChatResponse, type ContextSnippet } from "../api/client";

interface Message {
  role: "user" | "assistant";
  content: string;
  snippets?: ContextSnippet[];
  latency_ms?: number;
}

export function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setLoading(true);

    try {
      const result: ChatResponse = await chatQuery(text);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: result.answer,
          snippets: result.snippets,
          latency_ms: result.latency_ms,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Failed to query RAG pipeline. Ensure ChromaDB is running.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen">
      <header className="px-6 py-4 border-b border-ide-border shrink-0">
        <h2 className="text-lg font-semibold text-ide-text flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-ide-accent" />
          AI Retrieval Interface
        </h2>
        <p className="text-xs text-ide-muted mt-0.5">
          Query CRM data with transparent retrieval context
        </p>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.length === 0 && (
              <div className="text-center py-20 text-ide-muted">
                <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p className="text-sm">Ask about your CRM leads</p>
                <p className="text-xs mt-1 font-mono">
                  e.g. &quot;Show FinTech prospects in negotiation stage&quot;
                </p>
              </div>
            )}
            {messages.map((msg, i) => (
              <ChatBubble key={i} message={msg} />
            ))}
            {loading && (
              <div className="flex gap-2 text-ide-muted text-sm">
                <span className="animate-pulse font-mono">[RETRIEVING...]</span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={handleSend}
            className="p-4 border-t border-ide-border shrink-0"
          >
            <div className="flex gap-2 max-w-4xl mx-auto">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Query the CRM vector store..."
                className="flex-1 bg-ide-panel border border-ide-border rounded-ide px-4 py-2.5 text-sm text-ide-text focus:outline-none focus:border-ide-accent font-mono"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="px-4 py-2.5 rounded-ide bg-ide-accent hover:bg-blue-600 text-white disabled:opacity-50 transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function ChatBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-ide p-4 ${
          isUser
            ? "bg-ide-accent/20 border border-ide-accent/30"
            : "glass-panel"
        }`}
      >
        <p className="text-sm text-ide-text whitespace-pre-wrap leading-relaxed">
          {message.content}
        </p>
        {!isUser && message.latency_ms !== undefined && (
          <p className="text-[10px] font-mono text-ide-muted mt-2">
            retrieval: {message.latency_ms}ms
          </p>
        )}
        {!isUser && message.snippets && message.snippets.length > 0 && (
          <SnippetPanel snippets={message.snippets} />
        )}
      </div>
    </div>
  );
}

function SnippetPanel({ snippets }: { snippets: ContextSnippet[] }) {
  const [open, setOpen] = useState(true);

  return (
    <div className="mt-4 border-t border-ide-border pt-3">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 text-xs font-medium text-ide-accent w-full"
      >
        <FileSearch className="w-3.5 h-3.5" />
        Retrieved Context Snippets ({snippets.length})
        {open ? (
          <ChevronUp className="w-3.5 h-3.5 ml-auto" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 ml-auto" />
        )}
      </button>
      {open && (
        <div className="mt-3 space-y-2 max-h-64 overflow-y-auto">
          {snippets.map((s) => (
            <div
              key={s.record_id}
              className="bg-ide-bg rounded-ide p-3 border border-ide-border"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-mono text-xs text-ide-success">
                  {s.record_id}
                </span>
                <span className="font-mono text-[10px] text-ide-muted">
                  score: {(s.score * 100).toFixed(1)}%
                </span>
              </div>
              <pre className="text-[11px] font-mono text-ide-dim whitespace-pre-wrap leading-relaxed">
                {s.content}
              </pre>
              <pre className="text-[10px] font-mono text-ide-accent/70 mt-2 overflow-x-auto">
                {JSON.stringify(s.metadata, null, 2)}
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
