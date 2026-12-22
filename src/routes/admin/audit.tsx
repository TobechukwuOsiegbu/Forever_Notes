import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";

import { AdminShell } from "@/components/admin/AdminShell";
import { NOTEBOOK_TITLE } from "@/lib/letters";
import { useAdminAuditLogs } from "@/lib/use-admin";

const title = `Seal Log — Curator's Desk — ${NOTEBOOK_TITLE}`;

export const Route = createFileRoute("/_admin/audit")({
  head: () => ({ meta: [{ title }] }),
  component: AdminAuditPage,
});

function AdminAuditPage() {
  const { data: logs, isPending, error } = useAdminAuditLogs();
  const [query, setQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");

  const actionTypes = useMemo(() => {
    const set = new Set((logs ?? []).map((entry) => entry.action));
    return ["ALL", ...Array.from(set).sort()];
  }, [logs]);

  const filtered = useMemo(() => {
    const list = logs ?? [];
    const q = query.trim().toLowerCase();
    return list.filter((entry) => {
      if (actionFilter !== "ALL" && entry.action !== actionFilter) return false;
      if (!q) return true;
      return (
        entry.summary.toLowerCase().includes(q) ||
        entry.adminName.toLowerCase().includes(q) ||
        entry.action.toLowerCase().includes(q) ||
        entry.targetId.toLowerCase().includes(q)
      );
    });
  }, [logs, query, actionFilter]);

  return (
    <AdminShell
      sectionTitle="Seal Log"
      isLoading={isPending}
      error={error instanceof Error ? error : null}
    >
      <div className="animate-paper space-y-8">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/12 pb-6">
          <div>
            <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-oxblood/75">
              Accountability Trail
            </p>
            <h1 className="mt-2 font-display text-4xl italic">Curator&apos;s Seal Log</h1>
          </div>
          <p className="font-mono text-xs tabular-nums text-ink/55">
            {filtered.length} recorded actions
          </p>
        </header>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative block w-full sm:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-ink/40"
              aria-hidden="true"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search curator, action, or summary…"
              className="h-10 w-full border border-ink/15 bg-sheet pl-9 pr-3 text-sm placeholder:text-ink/40 focus:border-oxblood focus:outline-none"
            />
          </label>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            aria-label="Filter by action type"
            className="h-10 border border-ink/15 bg-sheet px-3 font-mono text-xs uppercase text-ink focus:border-oxblood focus:outline-none"
          >
            {actionTypes.map((type) => (
              <option key={type} value={type}>
                {type === "ALL" ? "All Actions" : type}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto border border-ink/12 bg-sheet">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-ink/12 font-mono text-[10px] tracking-widest uppercase text-ink/50">
                <th className="px-4 py-3 font-normal">Timestamp</th>
                <th className="px-4 py-3 font-normal">Curator</th>
                <th className="px-4 py-3 font-normal">Action</th>
                <th className="px-4 py-3 font-normal">Target</th>
                <th className="px-4 py-3 font-normal">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/8 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-ink/50">
                    No seal log entries match that filter.
                  </td>
                </tr>
              ) : (
                filtered.map((entry) => (
                  <tr key={entry.id} className="transition-colors hover:bg-ink/[0.02]">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs tabular-nums text-ink/55">
                      {entry.createdAt.replace("T", " ").slice(0, 16)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-display text-base italic">
                      {entry.adminName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] uppercase tracking-wider text-oxblood">
                      {entry.action}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-ink/55">
                      {entry.targetType}
                    </td>
                    <td className="px-4 py-3 text-ink/85">{entry.summary}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
