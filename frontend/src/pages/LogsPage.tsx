import { useEffect, useRef, useState } from "react";
import { Terminal, Activity, Gauge as GaugeIcon } from "lucide-react";
import {
  fetchAnalytics,
  fetchLogs,
  type Analytics,
  type LogEntry,
} from "../api/client";
import { Gauge } from "../components/Gauge";

const levelColors: Record<string, string> = {
  INFO: "text-ide-success",
  DEBUG: "text-ide-dim",
  ERROR: "text-ide-error",
};

export function LogsPage() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const consoleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchAnalytics().then(setAnalytics).catch(() => null);
    const interval = setInterval(
      () => fetchAnalytics().then(setAnalytics).catch(() => null),
      3000
    );
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    fetchLogs(100).then(setLogs).catch(() => null);

    const source = new EventSource("/api/logs/stream");
    source.onmessage = (event) => {
      const entry: LogEntry = JSON.parse(event.data);
      setLogs((prev) => [...prev.slice(-199), entry]);
    };
    source.onerror = () => {
      source.close();
    };
    return () => source.close();
  }, []);

  useEffect(() => {
    if (consoleRef.current) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="flex flex-col h-screen">
      <header className="px-6 py-4 border-b border-ide-border shrink-0">
        <h2 className="text-lg font-semibold text-ide-text flex items-center gap-2">
          <Terminal className="w-5 h-5 text-ide-accent" />
          System Orchestrator Logs & Analytics
        </h2>
        <p className="text-xs text-ide-muted mt-0.5">
          Performance dashboard and live LangChain trace console
        </p>
      </header>

      <div className="flex-1 overflow-hidden flex flex-col p-6 gap-4">
        <div className="grid grid-cols-3 gap-4 shrink-0">
          <Gauge
            label="Vector DB Capacity"
            value={analytics?.vector_db_capacity ?? 0}
            max={analytics?.vector_db_max ?? 5000}
            color="#3b82f6"
          />
          <Gauge
            label="Token Usage"
            value={analytics?.token_usage ?? 0}
            max={100000}
            unit=" tok"
            color="#8b5cf6"
          />
          <div className="glass-panel rounded-ide p-4 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-ide-success" />
              <span className="text-xs font-medium text-ide-dim uppercase tracking-wider">
                Retrieval Precision
              </span>
            </div>
            <span className="font-mono text-3xl text-ide-success">
              {analytics?.retrieval_precision ?? 0}%
            </span>
            <span className="text-xs text-ide-muted font-mono">
              avg latency: {analytics?.avg_latency_ms ?? 0}ms ·{" "}
              {analytics?.total_queries ?? 0} queries
            </span>
          </div>
        </div>

        <div className="flex-1 glass-panel rounded-ide flex flex-col min-h-0 overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-2.5 border-b border-ide-border shrink-0">
            <GaugeIcon className="w-4 h-4 text-ide-muted" />
            <span className="text-xs font-medium text-ide-dim">
              Live Orchestrator Trace
            </span>
            <span className="ml-auto text-[10px] font-mono text-ide-muted">
              SSE /api/logs/stream
            </span>
          </div>
          <div
            ref={consoleRef}
            className="flex-1 overflow-y-auto p-4 font-mono text-xs leading-5"
          >
            {logs.length === 0 && (
              <span className="text-ide-muted">Waiting for log stream...</span>
            )}
            {logs.map((log, i) => (
              <div key={`${log.timestamp}-${i}`} className="flex gap-2">
                <span className="text-ide-muted shrink-0">
                  {new Date(log.timestamp).toLocaleTimeString()}
                </span>
                <span
                  className={`shrink-0 font-semibold ${
                    levelColors[log.level] ?? "text-ide-dim"
                  }`}
                >
                  [{log.level}]
                </span>
                <span className="text-ide-text">{log.message}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
