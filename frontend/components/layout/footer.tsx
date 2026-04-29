import { ShieldAlert } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-white/5 bg-slate-950/40">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3 text-sm text-slate-500">
          <ShieldAlert className="size-4 text-aero-400" />
          <span>
            Decision support, not autopilot — every action is reviewed by an OCC
            controller.
          </span>
        </div>
        <div className="text-xs text-slate-500">
          FlightShield · AeroVista Airlines · Internal prototype · v1.0
        </div>
      </div>
    </footer>
  );
}
