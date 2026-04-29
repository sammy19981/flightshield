import { cn } from "@/lib/utils";

interface Props {
  counts: { High: number; Medium: number; Low: number };
  total: number;
}

export function BandSummary({ counts, total }: Props) {
  const bands = [
    {
      key: "High",
      value: counts.High,
      color: "bg-rose-500",
      tone: "text-rose-300 border-rose-500/30 bg-rose-500/10",
      caption: "Proactive action required",
    },
    {
      key: "Medium",
      value: counts.Medium,
      color: "bg-amber-500",
      tone: "text-amber-300 border-amber-500/30 bg-amber-500/10",
      caption: "Active monitoring queue",
    },
    {
      key: "Low",
      value: counts.Low,
      color: "bg-emerald-500",
      tone: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
      caption: "Routine — no action",
    },
  ];

  return (
    <div>
      <div className="flex h-2 overflow-hidden rounded-full border border-white/5">
        {bands.map((b) => {
          const w = total ? (b.value / total) * 100 : 0;
          return (
            <div
              key={b.key}
              className={cn(b.color, "transition-all duration-500")}
              style={{ width: `${w}%` }}
            />
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3">
        {bands.map((b) => {
          const share = total ? (b.value / total) * 100 : 0;
          return (
            <div
              key={b.key}
              className={cn(
                "rounded-xl border px-4 py-3 text-left",
                b.tone,
              )}
            >
              <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.16em] opacity-80">
                <span className={cn("size-1.5 rounded-full", b.color)} />
                {b.key} band
              </div>
              <div className="mt-1 text-2xl font-semibold text-slate-100 tabular-nums">
                {b.value.toLocaleString()}
              </div>
              <div className="mt-0.5 text-xs text-slate-400">
                {share.toFixed(1)}% · {b.caption}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
