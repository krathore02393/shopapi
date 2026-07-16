import { useState } from "react";
import { AIAPI } from "../api/endpoints";
import { useAi } from "../context/AiContext";
import { useToast } from "./Toast";
import { AxiosError } from "axios";

export default function AiDescriptionWriter() {
  const { enabled } = useAi();
  const notify = useToast();
  const [name, setName] = useState("");
  const [keywords, setKeywords] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    if (!name.trim()) return;
    setLoading(true);
    try {
      const res = await AIAPI.generateDescription(name, "", keywords);
      setResult(res.description);
    } catch (e) {
      notify(
        (e as AxiosError<{ detail?: string }>)?.response?.data?.detail ??
          "Generation failed",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card mt-6 p-6">
      <div className="flex items-center gap-2">
        <span className="text-lg">✨</span>
        <h2 className="font-semibold text-ink">AI Description Writer</h2>
        <span className="chip">Claude</span>
      </div>
      <p className="mt-1 text-sm text-muted">
        Draft a polished product description in seconds.
      </p>

      {!enabled ? (
        <p className="mt-4 rounded-xl border border-dashed border-line bg-surface-2 p-3 text-sm text-muted">
          Add an <code className="text-brand-300">ANTHROPIC_API_KEY</code> to
          enable — the UI is fully wired up.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Product name (e.g. Wireless Earbuds Pro)"
            className="input"
          />
          <input
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
            placeholder="Key features / keywords (optional)"
            className="input"
          />
          <button
            onClick={generate}
            disabled={loading || !name.trim()}
            className="btn-primary"
          >
            {loading ? "Writing…" : "Generate description"}
          </button>

          {result && (
            <div className="rounded-xl border border-line bg-surface-2 p-4">
              <p className="text-sm leading-relaxed text-ink">{result}</p>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(result);
                  notify("Copied to clipboard");
                }}
                className="btn-ghost mt-3 text-sm"
              >
                Copy
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
