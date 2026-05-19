const API_BASE = "/api";

export interface HealthStatus {
  chromadb: boolean;
  llm: boolean;
  record_count: number;
}

export interface Analytics {
  vector_db_capacity: number;
  vector_db_max: number;
  token_usage: number;
  retrieval_precision: number;
  avg_latency_ms: number;
  total_queries: number;
}

export interface ContextSnippet {
  record_id: string;
  content: string;
  metadata: Record<string, string>;
  score: number;
}

export interface ChatResponse {
  answer: string;
  snippets: ContextSnippet[];
  latency_ms: number;
  token_usage: number;
}

export interface LogEntry {
  level: "INFO" | "DEBUG" | "ERROR";
  message: string;
  timestamp: string;
}

export async function fetchHealth(): Promise<HealthStatus> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error("Health check failed");
  return res.json();
}

export async function fetchAnalytics(): Promise<Analytics> {
  const res = await fetch(`${API_BASE}/analytics`);
  if (!res.ok) throw new Error("Analytics fetch failed");
  return res.json();
}

export async function ingestLead(data: {
  name: string;
  email: string;
  company: string;
  notes: string;
  metadata: Record<string, unknown>;
}): Promise<{ record_id: string; message: string }> {
  const res = await fetch(`${API_BASE}/ingest/lead`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Ingest failed");
  }
  return res.json();
}

export async function seedLeads(count = 1000): Promise<{ inserted: number }> {
  const res = await fetch(`${API_BASE}/ingest/seed?count=${count}`, {
    method: "POST",
  });
  if (!res.ok) throw new Error("Seed failed");
  return res.json();
}

export async function chatQuery(message: string): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/chat/query`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, top_k: 5 }),
  });
  if (!res.ok) throw new Error("Chat query failed");
  return res.json();
}

export async function fetchLogs(limit = 100): Promise<LogEntry[]> {
  const res = await fetch(`${API_BASE}/logs?limit=${limit}`);
  if (!res.ok) throw new Error("Logs fetch failed");
  return res.json();
}
