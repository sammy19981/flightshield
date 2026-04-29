import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition",
  {
    variants: {
      variant: {
        default:
          "border-slate-200/70 bg-slate-100/60 text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200",
        high:
          "border-rose-500/30 bg-rose-500/10 text-rose-300 dark:text-rose-300 text-rose-700 [.dark_&]:text-rose-300",
        medium:
          "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
        low:
          "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
        outline:
          "border-slate-300/60 text-slate-600 dark:border-white/10 dark:text-slate-300",
        brand:
          "border-aero-500/30 bg-aero-500/10 text-aero-700 dark:text-aero-300",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export function RiskBadge({ band }: { band: "High" | "Medium" | "Low" | string }) {
  const v =
    band === "High" ? "high" : band === "Medium" ? "medium" : band === "Low" ? "low" : "default";
  return (
    <Badge variant={v as any}>
      <span
        className={cn(
          "size-1.5 rounded-full",
          band === "High" && "bg-rose-400",
          band === "Medium" && "bg-amber-400",
          band === "Low" && "bg-emerald-400",
        )}
      />
      {band} risk
    </Badge>
  );
}
