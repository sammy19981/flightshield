"use client";

import * as React from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Search } from "lucide-react";
import Link from "next/link";

import type { FlightRecord } from "@/lib/types";
import { cn, formatNum, formatPct } from "@/lib/utils";
import { RiskBadge } from "@/components/ui/badge";

type Props = {
  flights: FlightRecord[];
  carriers: string[];
  origins: string[];
  destinations: string[];
  /** When set, the table is pre-scoped to this carrier and the carrier
   * selector is hidden (the global tenant selector takes over). */
  lockedCarrier?: string;
};

const columnHelper = createColumnHelper<FlightRecord>();

export function FlightTable({
  flights,
  carriers,
  origins,
  destinations,
  lockedCarrier,
}: Props) {
  const [search, setSearch] = React.useState("");
  const [carrier, setCarrier] = React.useState<string>(lockedCarrier ?? "");
  React.useEffect(() => {
    if (lockedCarrier) setCarrier(lockedCarrier);
  }, [lockedCarrier]);
  const [origin, setOrigin] = React.useState<string>("");
  const [destination, setDestination] = React.useState<string>("");
  const [band, setBand] = React.useState<string>("");
  const [minRisk, setMinRisk] = React.useState<number>(0);
  const [sorting, setSorting] = React.useState<SortingState>([
    { id: "disruption_risk", desc: true },
  ]);

  const filtered = React.useMemo(() => {
    const s = search.trim().toUpperCase();
    return flights.filter((f) => {
      if (carrier && f.carrier !== carrier) return false;
      if (origin && f.origin !== origin) return false;
      if (destination && f.destination !== destination) return false;
      if (band && f.risk_band !== band) return false;
      if (minRisk && f.disruption_risk < minRisk) return false;
      if (s) {
        const matches =
          f.origin.includes(s) ||
          f.destination.includes(s) ||
          f.carrier.includes(s) ||
          f.flight_number.includes(s) ||
          f.flight_id.toUpperCase().includes(s);
        if (!matches) return false;
      }
      return true;
    });
  }, [flights, search, carrier, origin, destination, band, minRisk]);

  const columns = React.useMemo(
    () => [
      columnHelper.accessor("flight_number", {
        header: "Flight",
        cell: (info) => {
          const f = info.row.original;
          return (
            <Link
              href={`/flights/${encodeURIComponent(f.flight_id)}`}
              className="flex flex-col leading-tight"
            >
              <span className="font-semibold text-slate-100 group-hover:text-aero-300">
                {f.carrier} {f.flight_number}
              </span>
              <span className="text-xs text-slate-500">{f.flight_date}</span>
            </Link>
          );
        },
      }),
      columnHelper.accessor("origin", {
        header: "Route",
        cell: (info) => {
          const f = info.row.original;
          return (
            <div className="leading-tight">
              <div className="font-medium text-slate-100 tabular-nums">
                {f.origin} → {f.destination}
              </div>
              <div className="text-xs text-slate-500">
                {f.scheduled_departure} · {formatNum(f.distance)} mi
              </div>
            </div>
          );
        },
      }),
      columnHelper.accessor("disruption_risk", {
        header: "Disruption risk",
        cell: (info) => {
          const v = info.getValue();
          return (
            <div className="flex items-center gap-3">
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/5">
                <div
                  className={cn(
                    "h-full rounded-full transition-all",
                    v >= 0.45
                      ? "bg-rose-500"
                      : v >= 0.2
                        ? "bg-amber-500"
                        : "bg-emerald-500",
                  )}
                  style={{ width: `${Math.min(100, v * 100)}%` }}
                />
              </div>
              <span className="tabular-nums font-semibold text-slate-100">
                {formatPct(v, 0)}
              </span>
            </div>
          );
        },
      }),
      columnHelper.accessor("cancellation_risk", {
        header: "Cancel risk",
        cell: (info) => {
          const v = info.getValue();
          return (
            <span
              className={cn(
                "tabular-nums",
                v >= 0.2 ? "text-rose-300" : "text-slate-400",
              )}
            >
              {formatPct(v, 0)}
            </span>
          );
        },
      }),
      columnHelper.accessor("risk_band", {
        header: "Band",
        cell: (info) => <RiskBadge band={info.getValue()} />,
      }),
      columnHelper.accessor("top_factors", {
        header: "Primary driver",
        cell: (info) => {
          const f = info.getValue();
          return (
            <span className="line-clamp-1 text-slate-300">
              {f?.[0] ?? "scheduled context"}
            </span>
          );
        },
      }),
    ],
    [],
  );

  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 20 } },
  });

  return (
    <div className="space-y-4">
      <div
        className={
          lockedCarrier
            ? "grid gap-3 md:grid-cols-[2fr_1fr_1fr_1fr]"
            : "grid gap-3 md:grid-cols-[2fr_1fr_1fr_1fr_1fr]"
        }
      >
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
          <input
            placeholder="Search flight number, carrier, airport…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 w-full rounded-xl border border-white/10 bg-white/5 pl-10 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-aero-400 focus:outline-none focus:ring-2 focus:ring-aero-500/40"
          />
        </div>
        {!lockedCarrier && (
          <Select
            value={carrier}
            onChange={(v) => setCarrier(v)}
            placeholder="All carriers"
            options={carriers}
          />
        )}
        <Select
          value={origin}
          onChange={(v) => setOrigin(v)}
          placeholder="Origin"
          options={origins}
        />
        <Select
          value={destination}
          onChange={(v) => setDestination(v)}
          placeholder="Destination"
          options={destinations}
        />
        <Select
          value={band}
          onChange={(v) => setBand(v)}
          placeholder="All bands"
          options={["High", "Medium", "Low"]}
        />
      </div>

      <div className="flex flex-col items-start gap-2 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
          <span className="rounded-full bg-white/5 px-3 py-1 font-medium">
            {filtered.length.toLocaleString()} matching flights
          </span>
          <span>
            Showing top {table.getRowModel().rows.length} of {filtered.length}
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span>Min disruption risk</span>
          <input
            type="range"
            min={0}
            max={0.9}
            step={0.05}
            value={minRisk}
            onChange={(e) => setMinRisk(Number(e.target.value))}
            className="h-1 w-48 cursor-pointer appearance-none rounded-full bg-white/10 accent-aero-400"
          />
          <span className="tabular-nums font-semibold text-slate-100">
            {(minRisk * 100).toFixed(0)}%
          </span>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/40">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id} className="border-b border-white/10">
                  {hg.headers.map((h) => (
                    <th
                      key={h.id}
                      className="cursor-pointer px-4 py-3 text-left text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500 hover:text-slate-200"
                      onClick={h.column.getToggleSortingHandler()}
                    >
                      <span className="inline-flex items-center gap-1">
                        {flexRender(
                          h.column.columnDef.header,
                          h.getContext(),
                        )}
                        {h.column.getIsSorted() === "asc" && (
                          <ArrowUp className="size-3" />
                        )}
                        {h.column.getIsSorted() === "desc" && (
                          <ArrowDown className="size-3" />
                        )}
                      </span>
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className="group border-b border-white/5 transition hover:bg-white/[0.03]"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3 align-middle">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 bg-slate-950/60 px-4 py-3 text-xs text-slate-400">
          <div>
            Page {table.getState().pagination.pageIndex + 1} of{" "}
            {table.getPageCount() || 1}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="inline-flex size-8 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:bg-white/5 disabled:opacity-30"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="inline-flex size-8 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:bg-white/5 disabled:opacity-30"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Select({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-10 rounded-xl border border-white/10 bg-white/5 px-3 text-sm text-slate-100 focus:border-aero-400 focus:outline-none focus:ring-2 focus:ring-aero-500/40"
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o} value={o} className="bg-slate-900 text-slate-100">
          {o}
        </option>
      ))}
    </select>
  );
}
