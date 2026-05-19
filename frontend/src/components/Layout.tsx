import { NavLink, Outlet } from "react-router-dom";
import {
  Database,
  MessageSquare,
  Terminal,
  Cpu,
  Layers,
} from "lucide-react";
import { useEffect, useState } from "react";
import { fetchHealth, type HealthStatus } from "../api/client";
import { StatusBadge } from "./StatusBadge";

const navItems = [
  { to: "/", label: "CRM Data", icon: Database },
  { to: "/chat", label: "RAG Chat", icon: MessageSquare },
  { to: "/logs", label: "Orchestrator", icon: Terminal },
];

export function Layout() {
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    const load = () => fetchHealth().then(setHealth).catch(() => null);
    load();
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen flex bg-ide-bg">
      <aside className="w-56 border-r border-ide-border flex flex-col shrink-0">
        <div className="p-4 border-b border-ide-border">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-ide bg-ide-accent/20">
              <Cpu className="w-5 h-5 text-ide-accent" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-ide-text tracking-tight">
                RAG.Engine
              </h1>
              <p className="text-[10px] text-ide-muted font-mono">v1.0.0</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-ide text-sm transition-colors ${
                  isActive
                    ? "bg-ide-accent/15 text-ide-accent border border-ide-accent/30"
                    : "text-ide-dim hover:bg-ide-panel hover:text-ide-text"
                }`
              }
            >
              <Icon className="w-4 h-4" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-ide-border space-y-2">
          <div className="flex items-center gap-1.5 text-xs text-ide-muted px-1">
            <Layers className="w-3 h-3" />
            <span>Services</span>
          </div>
          <StatusBadge
            label="ChromaDB"
            connected={health?.chromadb ?? false}
          />
          <StatusBadge label="LLM" connected={health?.llm ?? false} />
          {health && (
            <p className="text-[10px] font-mono text-ide-muted px-1">
              {health.record_count.toLocaleString()} records indexed
            </p>
          )}
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0">
        <Outlet />
      </main>
    </div>
  );
}
