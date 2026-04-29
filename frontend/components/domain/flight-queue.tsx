"use client";

/**
 * FlightQueue — OCC pre-push flight watchlist.
 *
 * Who uses it:
 *   - OCC coordinators at shift start, scanning the top of the queue.
 *   - Hub station managers checking their station's exposure.
 *   - CX leads preparing proactive passenger communications.
 *
 * What it does:
 *   Ranks every scheduled flight by predicted disruption risk and lets a
 *   non-technical user filter, sort, tune the alert threshold, and click
 *   a row to open the drilldown.
 *
 * Non-obvious decisions:
 *   - Default sort = disruption_risk DESC. The queue's purpose IS the
 *     ranking — coordinators should never have to sort on load.
 *   - The risk slider caps at 90% rather than 100%: the 90%+ bucket is
 *     always a handful of flights and would dominate the slider range,
 *     leaving ops no useful resolution in the 20–60% zone they actually
 *     tune in.
 *   - `lockedCarrier` exists because FlightShield is multi-tenant. When a
 *     tenant carrier is set at the page level, we hide the carrier select
 *     so an analyst can't accidentally leave their tenant's scope.
 *   - Every cell ships a visible fallback ("—"). A dense ops console
 *     reads better with explicit blanks than silent emptiness.
 *
 * Output of a CRAFT-prompt exercise. Safe to drop into any page that
 * supplies a scored flight array; see /docs/CRAFT_Exercise.md.
 */

import * as React from "react";
import Link from "next/link";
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
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Search,
} from "lucide-react";

// ---------- Types ----------

export type RiskBand = "High" | "Medium" | "Low";

export interface Flight {
  flight_id: string;
  flight_number: string;
  carrier: string;
  origin: string;
  origin_city?: string;
  destination: string;
  destination_city?: string;
  scheduled_departure?: string;
  scheduled_arrival?: string;
  distance?: number;
  flight_date?: string;
  disruption_risk: number;
  cancellation_risk: number;
  risk_band: RiskBand;
  top_factors?: string[];
  recommendation?: string;
}

interface Props {
  flights: Flight[];
  carriers: string[];
  origins: string[];
  destinations: string[];
  /** Locked tenant carrier — hides the carrier select when set. */
  lockedCarrier?: string;
}

// ---------- Helpers ----------

// Guard numeric inputs — upstream payloads occasionally ship nulls/strings.
function asPct(v: unknown, digits = 0): string {
  const n = typeof v === "number" && Number.isFinite(v) ? v : NaN;
  return Number.isFinite(n) ? `${(n * 100).toFixed(digits)}%` : "—";
}

function asMiles(v: unknown): string {
  const n = typeof v === "number" && Number.isFinite(v) ? v : NaN;
  return Number.isFinite(n) ? `${Math.round(n).toLocaleString()} mi` : "—";
}

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

const BAND_STYLE: Record<RiskBand, string> = {
  High: "border-rose-500/30 bg-rose-500/10 text-rose-300",
  Medium: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  Low: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
};

// ---------- Component ----------

const columnHelper = createColumnHelper<Flight>();

export function FlightQueue({
  flights,
  carriers,
  origins,
  destinations,
  lockedCarrier,
}: Props) {
  // Defensive copy — never trust the payload shape.
  const safeFlights: Flight[] = React.useMemo(
    () => (Array.isArray(flights) ? flights.filter(Boolean) : []),
    [flights],
  );

  // Filter state is local-only — parent pages pre-scope the array.
  const [search, setSearch] = React.useState("");
  const [carrier, setCarrier] = React.useState(lockedCarrier ?? "");
  const [origin, setOrigin] = React.useState("");
  const [destination, setDestination] = React.useState("");
  const [band, setBand] = React.useState("");
  const [minRisk, setMinRisk] = React.useState(0);
  const [sorting, setSorting] = React.useState<SortingState>([
    { id: "disruption_risk", desc: true },
  ]);

  // Keep the carrier state in sync if a parent changes tenants at runtime.
  React.useEffect(() => {
    if (lockedCarrier !== undefined) setCarrier(lockedCarrier);
  }, [lockedCarrier]);

  // On-the-fly filter. For 3–10k rows this is cheap; above that we'd push
  // it to the server, but the queue is intentionally pre-scoped upstream.
  const filtered = React.useMemo(() => {
    const q = search.trim().toUpperCase();
    return safeFlights.filter((f) => {
      if (carrier && f.carrier !== carrier) return false;
      if (origin && f.origin !== origin) return false;
      if (destination && f.destination !== destination) return false;
      if (band && f.risk_band !== band) return false;
      if (minRisk && (f.disruption_risk ?? 0) < minRisk) return false;
      if (q) {
        const hay =
          `${f.carrier} ${f.flight_number} ${f.origin} ${f.destination} ${f.flight_id}`.toUpperCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [safeFlights, search, carrier, origin, destination, band, minRisk]);

  // Every cell is individually resilient — ops never wants a blank row.
  const columns = React.useMemo(
    () => [
      columnHelper.accessor("flight_number", {
        header: "Flight",
        cell: ({ row }) => {
          const f = row.original;
          return (
            <Link
              href={`/flights/${encodeURIComponent(f.flight_id)}`}
              className="group block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-aero-400"
            >
              <div className="font-semibold text-slate-100 group-hover:text-aero-300">
                {f.carrier ?? "—"} {f.flight_number ?? "—"}
              </div>
              <div className="text-xs text-slate-500">
                {f.flight_date ?? "—"}
              </div>
            </Link>
          );
        },
      }),
      columnHelper.accessor("origin", {
        header: "Route",
        cell: ({ row }) => {
          const f = row.original;
          return (
            <div className="leading-tight">
              <div className="font-medium text-slate-100 tabular-nums">
                {f.origin ?? "—"} → {f.destination ?? "—"}
              </div>
              <div className="text-xs text-slate-500">
                {f.scheduled_departure ?? "—"} · {asMiles(f.distance)}
              </div>
            </div>
          );
        },
      }),
      columnHelper.accessor("disruption_risk", {
        header: "Disruption risk",
        cell: ({ getValue }) => {
          const v = getValue();
          const n = typeof v === "number" && Number.isFinite(v) ? v : 0;
          return (
            <div className="flex items-center gap-3">
              <div
                role="img"
                aria-label={`Disruption risk ${asPct(v)}`}
                className="h-1.5 w-24 overflow-hidden rounded-full bg-white/5"
              >
                <div
                  className={cx(
                    "h-full rounded-full transition-all",
                    n >= 0.45
                      ? "bg-rose-500"
                      : n >= 0.2
                        ? "bg-amber-500"
                        : "bg-emerald-500",
                  )}
                  style={{ width: `${Math.min(100, n * 100)}%` }}
                />
              </div>
              <span className="tabular-nums font-semibold text-slate-100">
                {asPct(v)}
              </span>
            </div>
          );
        },
      }),
      columnHelper.accessor("cancellation_risk", {
        header: "Cancel risk",
        cell: ({ getValue }) => {
          const v = getValue();
          const n = typeof v === "number" && Number.isFinite(v) ? v : 0;
          return (
            <span
              className={cx(
                "tabular-nums",
                n >= 0.2 ? "text-rose-300" : "text-slate-400",
              )}
            >
              {asPct(v)}
            </span>
          );
        },
      }),
      columnHelper.accessor("risk_band", {
        header: "Band",
        cell: ({ getValue }) => {
          const b = getValue();
          const cls =
            b && BAND_STYLE[b as RiskBand]
              ? BAND_STYLE[b as RiskBand]
              : "border-slate-500/30 bg-white/5 text-slate-400";
          return (
            <span
              className={cx(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                cls,
              )}
            >
              {b ?? "—"}
            </span>
          );
        },
      }),
      columnHelper.accessor("top_factors", {
        header: "Primary driver",
        cell: ({ getValue }) => {
          const f = getValue();
          const first =
            Array.isArray(f) && f.length > 0 ? f[0] : "scheduled context";
          return (
            <span className="line-clamp-1 text-slate-300" title={first}>
              {first}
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

  const pageRows = table.getRowModel().rows;
  const hasResults = pageRows.length > 0;

  return (
    <div className="space-y-4">
      {/* Filter row — collapses a column when a tenant carrier is locked. */}
      <div
        className={cx(
          "grid gap-3",
          lockedCarrier
            ? "md:grid-cols-[2fr_1fr_1fr_1fr]"
            : "md:grid-cols-[2fr_1fr_1fr_1fr_1fr]",
        )}
      >
        <label className="relative block">
          <span className="sr-only">Search flights</span>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search flight, carrier, airport…"
            className="h-10 w-full rounded-xl border border-white/10 bg-white/5 pl-10 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-aero-400 focus:outline-none focus:ring-2 focus:ring-aero-500/40"
          />
        </label>

        {!lockedCarrier && (
          <Select
            value={carrier}
            onChange={setCarrier}
            placeholder="All carriers"
            options={carriers}
            label="Carrier"
          />
        )}
        <Select
          value={origin}
          onChange={setOrigin}
          placeholder="Origin"
          options={origins}
          label="Origin"
        />
        <Select
          value={destination}
          onChange={setDestination}
          placeholder="Destination"
          options={destinations}
          label="Destination"
        />
        <Select
          value={band}
          onChange={setBand}
          placeholder="All bands"
          options={["High", "Medium", "Low"]}
          label="Risk band"
        />
      </div>

      {/* Summary + threshold slider */}
      <div className="flex flex-col items-start gap-2 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
          <span className="rounded-full bg-white/5 px-3 py-1 font-medium">
            {filtered.length.toLocaleString()} matching flights
          </span>
          <span>
            Showing {pageRows.length} of {filtered.length}
          </span>
        </div>
        <label className="flex items-center gap-3 text-xs text-slate-400">
          <span>Min disruption risk</span>
          <input
            type="range"
            min={0}
            max={0.9}
            step={0.05}
            value={minRisk}
            onChange={(e) => setMinRisk(Number(e.target.value))}
            aria-label="Minimum disruption risk"
            className="h-1 w-48 cursor-pointer appearance-none rounded-full bg-white/10 accent-aero-400"
          />
          <span className="tabular-nums font-semibold text-slate-100">
            {(minRisk * 100).toFixed(0)}%
          </span>
        </label>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/40">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id} className="border-b border-white/10">
                  {hg.headers.map((h) => {
                    const sorted = h.column.getIsSorted();
                    return (
                      <th
                        key={h.id}
                        scope="col"
                        aria-sort={
                          sorted === "asc"
                            ? "ascending"
                            : sorted === "desc"
                              ? "descending"
                              : "none"
                        }
                        tabIndex={0}
                        className="cursor-pointer select-none px-4 py-3 text-left text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500 hover:text-slate-200 focus-visible:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aero-400"
                        onClick={h.column.getToggleSortingHandler()}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            h.column.toggleSorting();
                          }
                        }}
                      >
                        <span className="inline-flex items-center gap-1">
                          {flexRender(
                            h.column.columnDef.header,
                            h.getContext(),
                          )}
                          {sorted === "asc" && <ArrowUp className="size-3" />}
                          {sorted === "desc" && <ArrowDown className="size-3" />}
                        </span>
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {hasResults ? (
                pageRows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-white/5 transition hover:bg-white/[0.03]"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3 align-middle">
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-14">
                    <div className="mx-auto flex max-w-sm flex-col items-center gap-2 text-center">
                      <div className="flex size-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-400">
                        <Inbox className="size-5" />
                      </div>
                      <div className="text-sm font-semibold text-slate-100">
                        No flights match your filters
                      </div>
                      <p className="text-xs text-slate-500">
                        Try clearing a filter or dropping the minimum risk
                        threshold — the queue is already scoped by the tenant
                        in the top nav.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination footer */}
        <div className="flex items-center justify-between border-t border-white/10 bg-slate-950/60 px-4 py-3 text-xs text-slate-400">
          <div>
            Page {table.getState().pagination.pageIndex + 1} of{" "}
            {Math.max(1, table.getPageCount())}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label="Previous page"
              className="inline-flex size-8 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:bg-white/5 disabled:opacity-30"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label="Next page"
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

// ---------- Internal select ----------

interface SelectProps {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder: string;
  label: string;
}

function Select({ value, onChange, options, placeholder, label }: SelectProps) {
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-xl border border-white/10 bg-white/5 px-3 text-sm text-slate-100 focus:border-aero-400 focus:outline-none focus:ring-2 focus:ring-aero-500/40"
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o} className="bg-slate-900 text-slate-100">
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}
