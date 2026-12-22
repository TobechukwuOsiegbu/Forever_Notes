import { createFileRoute, Link } from "@tanstack/react-router";
import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";

import { AdminShell } from "@/components/admin/AdminShell";
import { NOTEBOOK_TITLE } from "@/lib/letters";
import { useAdminOverview, useUpdateAdminConfig } from "@/lib/use-admin";

const title = `Curator's Desk — ${NOTEBOOK_TITLE}`;
const description = "Archival overview of writers, paired notebooks, manuscripts, and seal logs.";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: AdminOverviewPage,
});

function AdminOverviewPage() {
  const { data, isPending, error, refetch, isFetching } = useAdminOverview();
  const updateConfig = useUpdateAdminConfig();

  const [defaultTitle, setDefaultTitle] = useState("");
  const [notice, setNotice] = useState("");
  const [tagsText, setTagsText] = useState("");

  useEffect(() => {
    if (!data?.config) return;
    setDefaultTitle(data.config.defaultNotebookTitle);
    setNotice(data.config.maintenanceNotice);
    setTagsText(data.config.suggestedTags.join(", "));
  }, [data?.config]);

  return (
    <AdminShell
      sectionTitle="Overview"
      isLoading={isPending}
      error={error instanceof Error ? error : null}
      action={
        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-2 whitespace-nowrap border border-ink/20 px-3 py-1.5 font-mono text-[10px] tracking-widest uppercase text-ink/70 transition-colors hover:border-oxblood hover:text-oxblood disabled:opacity-40"
        >
          <RefreshCw className={`size-3 ${isFetching ? "animate-spin" : ""}`} aria-hidden="true" />
          <span>Refresh</span>
        </button>
      }
    >
      {data && (
        <div className="animate-paper space-y-10">
          <header className="border-b border-ink/12 pb-6">
            <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-oxblood/75">
              Archival Ledger Summary
            </p>
            <h1 className="mt-2 text-balance font-display text-4xl italic leading-tight">
              The Curator&apos;s Ledger
            </h1>
            <p className="mt-2 max-w-2xl text-base text-ink/70">
              Oversee paired notebooks, manuscripts, revisions, and portrait plates kept across the
              collection.
            </p>
          </header>

          {/* 4-Column Ledger Strip */}
          <section
            aria-label="Key archival metrics"
            className="grid grid-cols-1 divide-y divide-ink/12 border border-ink/12 bg-sheet sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4"
          >
            <MetricCell
              label="Registered Writers"
              value={data.stats.totalUsers}
              detail={`${data.stats.unpairedUsers} unpaired · ${data.stats.adminCount} curators`}
              to="/admin/users"
            />
            <MetricCell
              label="Bound Couples"
              value={data.stats.pairedCouples}
              detail={`${data.stats.suspendedUsers} suspended accounts`}
              to="/admin/pairs"
            />
            <MetricCell
              label="Filed Manuscripts"
              value={data.stats.totalLetters}
              detail={`${data.stats.totalRevisions} total revisions`}
              to="/admin/letters"
            />
            <MetricCell
              label="Portrait Plates"
              value={data.stats.storageObjects}
              detail={`${data.stats.orphanedAssets} orphaned assets`}
              to="/admin/storage"
            />
          </section>

          {/* Chart + Recent Activity Split */}
          <section className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
            <div className="paper-grain relative border border-ink/12 bg-sheet p-6 sm:p-8">
              <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b border-ink/10 pb-4">
                <div>
                  <p className="font-mono text-[10px] tracking-widest uppercase text-oxblood/75">
                    Correspondence Cadence
                  </p>
                  <h2 className="mt-1 font-display text-2xl italic">
                    Manuscripts &amp; revisions by month
                  </h2>
                </div>
                <div className="flex items-center gap-4 font-mono text-[10px] uppercase tracking-widest text-ink/60">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block size-2 bg-oxblood" aria-hidden="true" />
                    Letters
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block size-2 bg-ink/50" aria-hidden="true" />
                    Revisions
                  </span>
                </div>
              </div>

              {data.activity.length === 0 ? (
                <div className="flex h-64 items-center justify-center border border-dashed border-ink/15 text-sm text-ink/50">
                  No writing cadence recorded yet.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={data.activity}
                      margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid stroke="currentColor" strokeOpacity={0.08} vertical={false} />
                      <XAxis
                        dataKey="period"
                        tick={{ fontSize: 11, fontFamily: "JetBrains Mono, monospace" }}
                        stroke="currentColor"
                        strokeOpacity={0.35}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fontFamily: "JetBrains Mono, monospace" }}
                        stroke="currentColor"
                        strokeOpacity={0.35}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--sheet)",
                          border: "1px solid var(--border)",
                          borderRadius: 0,
                          fontFamily: "JetBrains Mono, monospace",
                          fontSize: "11px",
                          color: "var(--ink)",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="revisions"
                        name="Revisions"
                        stroke="var(--ink)"
                        strokeOpacity={0.5}
                        fill="var(--ink)"
                        fillOpacity={0.08}
                        strokeWidth={1.5}
                      />
                      <Area
                        type="monotone"
                        dataKey="letters"
                        name="Letters"
                        stroke="var(--oxblood)"
                        fill="var(--oxblood)"
                        fillOpacity={0.14}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Recent Manuscripts & Seal Log */}
            <div className="border border-ink/12 bg-sheet p-6 sm:p-8">
              <div className="mb-4 flex items-baseline justify-between border-b border-ink/10 pb-3">
                <h2 className="font-display text-2xl italic">Recent Filings</h2>
                <Link
                  to="/admin/letters"
                  className="font-mono text-[10px] uppercase tracking-widest text-oxblood hover:underline"
                >
                  All →
                </Link>
              </div>
              {data.recentLetters.length === 0 ? (
                <p className="py-4 text-sm text-ink/50">No letters filed yet.</p>
              ) : (
                <ul className="divide-y divide-ink/8">
                  {data.recentLetters.map((letter) => (
                    <li key={letter.id} className="py-3">
                      <p className="truncate font-display text-lg italic">{letter.title}</p>
                      <p className="mt-0.5 font-mono text-[10px] tabular-nums text-ink/55">
                        {letter.authorName} · {letter.writtenAt} · {letter.revisions.length} rev
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mb-4 mt-8 flex items-baseline justify-between border-b border-ink/10 pb-3">
                <h2 className="font-display text-2xl italic">Seal Log</h2>
                <Link
                  to="/admin/audit"
                  className="font-mono text-[10px] uppercase tracking-widest text-oxblood hover:underline"
                >
                  Full log →
                </Link>
              </div>
              {data.recentAudit.length === 0 ? (
                <p className="py-4 text-sm text-ink/50">No curator actions recorded yet.</p>
              ) : (
                <ul className="divide-y divide-ink/8">
                  {data.recentAudit.slice(0, 4).map((entry) => (
                    <li key={entry.id} className="py-2.5">
                      <p className="text-sm leading-snug text-ink/85">{entry.summary}</p>
                      <p className="mt-0.5 font-mono text-[10px] tabular-nums text-ink/50">
                        {entry.adminName} · {entry.action} · {entry.createdAt.slice(0, 10)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Archival Defaults */}
          <section className="paper-grain relative border border-ink/12 bg-sheet p-6 sm:p-8">
            <div className="border-b border-ink/10 pb-4">
              <p className="font-mono text-[10px] tracking-widest uppercase text-oxblood/75">
                Notebook Defaults
              </p>
              <h2 className="mt-1 font-display text-2xl italic">
                Default folio title &amp; character tag presets
              </h2>
            </div>

            <form
              className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2"
              onSubmit={async (event) => {
                event.preventDefault();
                const suggestedTags = tagsText
                  .split(",")
                  .map((t) => t.trim())
                  .filter(Boolean);
                try {
                  await updateConfig.mutateAsync({
                    data: {
                      defaultNotebookTitle: defaultTitle,
                      maintenanceNotice: notice,
                      suggestedTags,
                    },
                  });
                  toast.success("Archival defaults saved");
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Could not save defaults");
                }
              }}
            >
              <label className="block">
                <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-widest text-ink/55">
                  Default notebook title for new writers
                </span>
                <input
                  value={defaultTitle}
                  onChange={(e) => setDefaultTitle(e.target.value)}
                  maxLength={120}
                  className="w-full border-b border-ink/20 bg-transparent pb-2 font-display text-2xl italic focus:border-oxblood focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-widest text-ink/55">
                  Curator notice (optional banner copy)
                </span>
                <input
                  value={notice}
                  onChange={(e) => setNotice(e.target.value)}
                  maxLength={240}
                  placeholder="Leave blank for none"
                  className="w-full border-b border-ink/20 bg-transparent pb-2 text-base placeholder:text-ink/30 focus:border-oxblood focus:outline-none"
                />
              </label>

              <label className="block md:col-span-2">
                <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-widest text-ink/55">
                  Suggested character tags (comma-separated)
                </span>
                <input
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  className="w-full border-b border-ink/20 bg-transparent pb-2 font-mono text-xs text-ink/80 focus:border-oxblood focus:outline-none"
                />
              </label>

              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={updateConfig.isPending}
                  className="bg-oxblood px-6 py-2.5 font-mono text-xs uppercase tracking-widest text-primary-foreground transition-transform hover:-translate-y-px disabled:opacity-40"
                >
                  {updateConfig.isPending ? "Saving…" : "Save defaults"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </AdminShell>
  );
}

function MetricCell({
  label,
  value,
  detail,
  to,
}: {
  label: string;
  value: number;
  detail: string;
  to: "/admin/users" | "/admin/pairs" | "/admin/letters" | "/admin/storage";
}) {
  return (
    <Link to={to} className="group block p-6 transition-colors hover:bg-ink/[0.02]">
      <p className="font-mono text-[10px] tracking-widest uppercase text-ink/55 group-hover:text-oxblood">
        {label}
      </p>
      <p className="mt-2 font-display text-4xl italic tabular-nums text-ink">{value}</p>
      <p className="mt-2 font-mono text-[11px] text-ink/55">{detail}</p>
    </Link>
  );
}
