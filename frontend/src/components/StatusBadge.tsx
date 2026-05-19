interface StatusBadgeProps {
  label: string;
  connected: boolean;
}

export function StatusBadge({ label, connected }: StatusBadgeProps) {
  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-ide glass-panel">
      <span
        className={`w-2 h-2 rounded-full ${
          connected ? "bg-ide-success shadow-[0_0_8px_#10b981]" : "bg-ide-error"
        }`}
      />
      <span className="text-xs font-medium text-ide-dim">{label}</span>
      <span
        className={`text-xs font-mono ${
          connected ? "text-ide-success" : "text-ide-error"
        }`}
      >
        {connected ? "ONLINE" : "OFFLINE"}
      </span>
    </div>
  );
}
