import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AIAPI, type AssistantProduct } from "../api/endpoints";
import { useAi } from "../context/AiContext";

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
  products?: AssistantProduct[];
}

const SUGGESTIONS = [
  "Recommend headphones under $200",
  "What's good for a home office?",
  "Show me the cheapest electronics",
];

export default function AiAssistant() {
  const { enabled } = useAi();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading]);

  const send = async (text: string) => {
    if (!text.trim() || loading) return;
    const history = messages.map((m) => ({ role: m.role, content: m.content }));
    setMessages((m) => [...m, { role: "user", content: text }]);
    setInput("");
    setLoading(true);
    try {
      const res = await AIAPI.assistant(text, history);
      setMessages((m) => [
        ...m,
        { role: "assistant", content: res.reply, products: res.products },
      ]);
    } catch (e) {
      const detail =
        (e as { response?: { data?: { detail?: string } } })?.response?.data
          ?.detail ?? "Something went wrong.";
      setMessages((m) => [...m, { role: "assistant", content: detail }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Launcher */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-2xl text-white shadow-[0_10px_40px_-8px_rgba(139,92,246,0.9)] transition hover:scale-105"
        aria-label="AI shopping assistant"
      >
        {open ? "✕" : "✨"}
      </button>

      {/* Panel */}
      {open && (
        <div className="fixed bottom-24 right-6 z-50 flex h-[32rem] w-[92vw] max-w-sm animate-fade-in flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
          <div className="flex items-center gap-2 border-b border-line bg-gradient-to-r from-brand-600/20 to-transparent px-4 py-3">
            <span className="text-lg">✨</span>
            <div>
              <div className="text-sm font-semibold text-ink">
                Aura Assistant
              </div>
              <div className="text-xs text-muted">Powered by Claude</div>
            </div>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.length === 0 && (
              <div className="space-y-3">
                <p className="text-sm text-muted">
                  {enabled
                    ? "Hi! Ask me to find products, compare options, or make recommendations."
                    : "Hi! I'm Aura ✨ — your AI shopping assistant. I help you discover products, compare options, and decide what to buy. Live chat is coming soon!"}
                </p>
                {enabled &&
                  SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="block w-full rounded-lg border border-line bg-surface-2 px-3 py-2 text-left text-sm text-muted transition hover:border-brand-500/50 hover:text-ink"
                    >
                      {s}
                    </button>
                  ))}
              </div>
            )}

            {messages.map((m, i) => (
              <div key={i}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${
                    m.role === "user"
                      ? "ml-auto bg-brand-600 text-white"
                      : "bg-surface-2 text-ink"
                  }`}
                >
                  {m.content}
                </div>
                {m.products && m.products.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {m.products.slice(0, 4).map((p) => (
                      <Link
                        key={p.id}
                        to={`/products/${p.slug}`}
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 p-2 transition hover:border-brand-500/50"
                      >
                        <img
                          src={p.image_url}
                          alt={p.name}
                          className="h-12 w-12 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium text-ink">
                            {p.name}
                          </div>
                          <div className="text-xs neon font-semibold">
                            ${p.price}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex gap-1 rounded-2xl bg-surface-2 px-4 py-3">
                {[0, 150, 300].map((d) => (
                  <span
                    key={d}
                    className="h-2 w-2 animate-bounce rounded-full bg-muted"
                    style={{ animationDelay: `${d}ms` }}
                  />
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="border-t border-line p-3"
          >
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={enabled ? "Ask anything…" : "Coming soon…"}
                disabled={!enabled || loading}
                className="input flex-1 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!enabled || loading || !input.trim()}
                className="rounded-xl bg-brand-600 px-4 font-semibold text-white transition hover:bg-brand-500 disabled:opacity-40"
              >
                →
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
