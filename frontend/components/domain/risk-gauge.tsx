import { cn } from "@/lib/utils";

interface Props {
  value: number;
  size?: number;
  label?: string;
}

export function RiskGauge({ value, size = 180, label }: Props) {
  const clamped = Math.min(Math.max(value, 0), 1);
  const stroke = 14;
  const radius = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * radius;
  const dash = circ * 0.75; // use 270deg arc
  const offset = dash * (1 - clamped);

  const tone =
    clamped >= 0.45
      ? { color: "#f43f5e", label: "High" }
      : clamped >= 0.2
        ? { color: "#f59e0b", label: "Medium" }
        : { color: "#10b981", label: "Low" };

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size} className="overflow-visible">
        <defs>
          <linearGradient id="gaugeFill" x1="0%" x2="100%" y1="0%" y2="0%">
            <stop offset="0%" stopColor={tone.color} stopOpacity="0.6" />
            <stop offset="100%" stopColor={tone.color} stopOpacity="1" />
          </linearGradient>
        </defs>
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          stroke="rgba(148,163,184,0.12)"
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          transform={`rotate(135 ${cx} ${cy})`}
        />
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          stroke="url(#gaugeFill)"
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${dash} ${circ}`}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(135 ${cx} ${cy})`}
          style={{ transition: "stroke-dashoffset 0.8s ease" }}
        />
        <text
          x={cx}
          y={cy - 2}
          textAnchor="middle"
          className={cn("fill-white")}
          style={{ fontSize: 36, fontWeight: 700, letterSpacing: "-0.02em" }}
        >
          {(clamped * 100).toFixed(0)}%
        </text>
        <text
          x={cx}
          y={cy + 22}
          textAnchor="middle"
          className="fill-slate-500"
          style={{ fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase" }}
        >
          {label ?? "Disruption risk"}
        </text>
      </svg>
      <div
        className="mt-2 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium"
        style={{
          background: `${tone.color}1a`,
          color: tone.color,
          border: `1px solid ${tone.color}55`,
        }}
      >
        <span
          className="size-1.5 rounded-full"
          style={{ background: tone.color }}
        />
        {tone.label} band
      </div>
    </div>
  );
}
