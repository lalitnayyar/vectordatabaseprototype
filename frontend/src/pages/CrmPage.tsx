import { useState } from "react";
import { Database, Upload, Zap, CheckCircle, AlertCircle } from "lucide-react";
import { ingestLead, seedLeads } from "../api/client";

const defaultMetadata = `{
  "industry": "SaaS",
  "stage": "qualified",
  "deal_value": 75000,
  "region": "US"
}`;

export function CrmPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [notes, setNotes] = useState("");
  const [metadata, setMetadata] = useState(defaultMetadata);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const handleIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      let parsedMeta: Record<string, unknown> = {};
      if (metadata.trim()) {
        parsedMeta = JSON.parse(metadata);
      }
      const result = await ingestLead({
        name,
        email,
        company,
        notes,
        metadata: parsedMeta,
      });
      showToast("success", result.message);
      setName("");
      setEmail("");
      setCompany("");
      setNotes("");
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Ingestion failed"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const result = await seedLeads(1000);
      showToast("success", `Seeded ${result.inserted} leads into ChromaDB`);
    } catch {
      showToast("error", "Bulk seed failed");
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="flex flex-col h-screen">
      <header className="px-6 py-4 border-b border-ide-border flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-lg font-semibold text-ide-text flex items-center gap-2">
            <Database className="w-5 h-5 text-ide-accent" />
            Data Ingestion & CRM Management
          </h2>
          <p className="text-xs text-ide-muted mt-0.5">
            Manual lead ingestion and bulk vector database seeding
          </p>
        </div>
        <button
          onClick={handleSeed}
          disabled={seeding}
          className="flex items-center gap-2 px-4 py-2 rounded-ide bg-ide-accent hover:bg-blue-600 text-white text-sm font-medium transition-colors disabled:opacity-50"
        >
          <Zap className="w-4 h-4" />
          {seeding ? "Seeding..." : "Seed 1000 Leads"}
        </button>
      </header>

      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-3xl mx-auto">
          {toast && (
            <div
              className={`mb-4 flex items-center gap-2 px-4 py-3 rounded-ide text-sm ${
                toast.type === "success"
                  ? "bg-ide-success/10 border border-ide-success/30 text-ide-success"
                  : "bg-ide-error/10 border border-ide-error/30 text-ide-error"
              }`}
            >
              {toast.type === "success" ? (
                <CheckCircle className="w-4 h-4" />
              ) : (
                <AlertCircle className="w-4 h-4" />
              )}
              {toast.message}
            </div>
          )}

          <form
            onSubmit={handleIngest}
            className="glass-panel rounded-ide p-6 space-y-5"
          >
            <div className="flex items-center gap-2 text-sm font-medium text-ide-dim mb-2">
              <Upload className="w-4 h-4" />
              Manual Lead Ingestion
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Name" value={name} onChange={setName} required />
              <Field
                label="Email"
                value={email}
                onChange={setEmail}
                type="email"
                required
              />
            </div>

            <Field
              label="Company"
              value={company}
              onChange={setCompany}
              required
            />

            <div>
              <label className="block text-xs font-medium text-ide-dim mb-1.5">
                Notes
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className="w-full bg-ide-bg border border-ide-border rounded-ide px-3 py-2 text-sm text-ide-text focus:outline-none focus:border-ide-accent resize-none"
                placeholder="Lead notes and context..."
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ide-dim mb-1.5">
                Metadata (JSON)
              </label>
              <textarea
                value={metadata}
                onChange={(e) => setMetadata(e.target.value)}
                rows={6}
                className="w-full bg-ide-bg border border-ide-border rounded-ide px-3 py-2 text-sm font-mono text-ide-success focus:outline-none focus:border-ide-accent resize-none"
                spellCheck={false}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-ide bg-ide-success/20 border border-ide-success/40 text-ide-success hover:bg-ide-success/30 text-sm font-medium transition-colors disabled:opacity-50"
            >
              {loading ? "Ingesting..." : "Ingest Lead Record"}
            </button>
          </form>

          <div className="mt-6 glass-panel rounded-ide p-4">
            <h3 className="text-xs font-medium text-ide-dim uppercase tracking-wider mb-3">
              Ingestion Pipeline
            </h3>
            <div className="flex items-center gap-2 font-mono text-xs text-ide-muted">
              <span className="text-ide-accent">Form</span>
              <span>→</span>
              <span className="text-ide-accent">Embed</span>
              <span>→</span>
              <span className="text-ide-accent">ChromaDB</span>
              <span>→</span>
              <span className="text-ide-success">Indexed</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-ide-dim mb-1.5">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full bg-ide-bg border border-ide-border rounded-ide px-3 py-2 text-sm text-ide-text focus:outline-none focus:border-ide-accent"
      />
    </div>
  );
}
