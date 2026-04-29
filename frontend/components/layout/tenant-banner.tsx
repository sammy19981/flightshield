import { Building2, Globe2 } from "lucide-react";
import Link from "next/link";

import { carrierName } from "@/lib/utils";

interface Props {
  carrier?: string;
}

/**
 * Small strip that appears under the page headline to make the active scope
 * explicit. FlightShield is sold as a standalone product that airlines can
 * stand up for their own operations; this banner makes that framing visible
 * in the demo.
 */
export function TenantBanner({ carrier }: Props) {
  if (!carrier) {
    return (
      <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/5 px-3 py-1 text-[11px] font-medium text-emerald-200">
        <Globe2 className="size-3" />
        AeroVista tenant view · all carriers
      </div>
    );
  }
  return (
    <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-aero-500/25 bg-aero-500/5 px-3 py-1 text-[11px] font-medium text-aero-200">
      <Building2 className="size-3" />
      Tenant scope · {carrier} {carrierName(carrier)}
    </div>
  );
}
