interface GaugeProps {
  label: string;
  value: number;
  max: number;
  unit?: string;
  color?: string;
}

export function Gauge({
  label,
  value,
  max,
  unit = "",
  color = "#3b82f6",
}: GaugeProps) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;

  return (
    <div className="glass-panel rounded-ide p-4 flex flex-col gap-3">
      <div className="flex justify-between items-center">
        <span className="text-xs font-medium text-ide-dim uppercase tracking-wider">
          {label}
        </span>
        <span className="font-mono text-sm text-ide-text">
          {value.toLocaleString()}
          {unit}
        </span>
      </div>
      <div className="h-2 bg-ide-bg rounded-ide overflow-hidden">
        <div
          className="h-full rounded-ide transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
      <span className="text-xs text-ide-muted font-mono">
        {pct.toFixed(1)}% capacity
      </span>
    </div>
  );
}
