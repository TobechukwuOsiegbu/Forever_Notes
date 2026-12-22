import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { AdminShell } from "@/components/admin/AdminShell";
import { PaperSheet } from "@/components/ledger/PaperSheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { AdminLetterRecord } from "@/lib/admin-types";
import { excerpt, longDate, NOTEBOOK_TITLE } from "@/lib/letters";
import { useAdminDeleteLetter, useAdminDeleteRevision, useAdminLetters } from "@/lib/use-admin";

const title = `Manuscripts — Curator's Desk — ${NOTEBOOK_TITLE}`;

export const Route = createFileRoute("/admin/letters")({
  head: () => ({ meta: [{ title }] }),
  component: AdminLettersPage,
});

type FilterMode = "all" | "revised" | "initial";

function AdminLettersPage() {
  const { data: letters, isPending, error } = useAdminLetters();
  const deleteLetter = useAdminDeleteLetter();
  const deleteRevision = useAdminDeleteRevision();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterMode>("all");
  const [inspectingId, setInspectingId] = useState<string | null>(null);
  const [viewingRevId, setViewingRevId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminLetterRecord | null>(null);

  const inspecting = useMemo(
    () => (letters ?? []).find((l) => l.id === inspectingId) ?? null,
    [letters, inspectingId],
  );

  const filtered = useMemo(() => {
    const list = letters ?? [];
    const q = query.trim().toLowerCase();
    return list.filter((letter) => {
      if (filter === "revised" && letter.revisions.length <= 1) return false;
      if (filter === "initial" && letter.revisions.length > 1) return false;
      if (!q) return true;
      return (
        letter.title.toLowerCase().includes(q) ||
        letter.authorName.toLowerCase().includes(q) ||
        letter.place.toLowerCase().includes(q) ||
        letter.body.toLowerCase().includes(q)
      );
    });
  }, [letters, query, filter]);

  const activeRevision =
    inspecting && viewingRevId
      ? (inspecting.revisions.find((r) => r.id === viewingRevId) ?? null)
      : null;

  return (
    <AdminShell
      sectionTitle="Manuscripts"
      isLoading={isPending}
      error={error instanceof Error ? error : null}
    >
      <div className="animate-paper space-y-8">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/12 pb-6">
          <div>
            <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-oxblood/75">
              Archive &amp; Revisions
            </p>
            <h1 className="mt-2 font-display text-4xl italic">Manuscripts Archive</h1>
          </div>
          <p className="font-mono text-xs tabular-nums text-ink/55">
            {filtered.length} of {(letters ?? []).length} manuscripts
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
              placeholder="Search title, author, place, or text…"
              className="h-10 w-full border border-ink/15 bg-sheet pl-9 pr-3 text-sm placeholder:text-ink/40 focus:border-oxblood focus:outline-none"
            />
          </label>

          <div className="flex flex-wrap items-center gap-1 border border-ink/12 bg-sheet p-1">
            {(
              [
                ["all", "All"],
                ["revised", "Revised"],
                ["initial", "Initial Draft"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`whitespace-nowrap px-3 py-1.5 font-mono text-[10px] tracking-widest uppercase transition-colors ${
                  filter === key
                    ? "bg-oxblood text-primary-foreground"
                    : "text-ink/60 hover:text-oxblood"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto border border-ink/12 bg-sheet">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-ink/12 font-mono text-[10px] tracking-widest uppercase text-ink/50">
                <th className="px-4 py-3 font-normal">Entry</th>
                <th className="px-4 py-3 font-normal">Manuscript</th>
                <th className="px-4 py-3 font-normal">Author</th>
                <th className="px-4 py-3 font-normal">Filed</th>
                <th className="px-4 py-3 text-right font-normal">Revisions</th>
                <th className="px-4 py-3 text-right font-normal">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/8 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-ink/50">
                    No manuscripts match that filter.
                  </td>
                </tr>
              ) : (
                filtered.map((letter) => (
                  <tr key={letter.id} className="transition-colors hover:bg-ink/[0.02]">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs tabular-nums text-ink/50">
                      #{String(letter.entryNo).padStart(2, "0")}
                    </td>
                    <td className="max-w-md px-4 py-3">
                      <p className="truncate font-display text-lg italic">{letter.title}</p>
                      <p className="mt-0.5 truncate text-xs text-ink/60">{excerpt(letter.body)}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink/80">
                      <span>{letter.authorName}</span>
                      {letter.partnerName && (
                        <span className="block font-mono text-[10px] text-ink/45">
                          to {letter.partnerName}
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs tabular-nums text-ink/60">
                      {letter.writtenAt}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs tabular-nums text-ink/75">
                      {letter.revisions.length}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setInspectingId(letter.id);
                          setViewingRevId(null);
                        }}
                        className="font-mono text-[10px] uppercase tracking-widest text-oxblood hover:underline"
                      >
                        Read →
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manuscript Reader Dialog */}
      <Dialog
        open={inspecting !== null}
        onOpenChange={(open) => {
          if (!open) {
            setInspectingId(null);
            setViewingRevId(null);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto rounded-none border-ink/15 bg-paper p-4 shadow-sheet sm:p-8">
          {inspecting && (
            <>
              <DialogHeader className="sr-only">
                <DialogTitle>{inspecting.title}</DialogTitle>
                <DialogDescription>Manuscript inspection and revision timeline</DialogDescription>
              </DialogHeader>

              <PaperSheet>
                <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-ink/10 pb-6">
                  <div>
                    <p className="mb-1.5 font-mono text-[10px] tracking-widest uppercase text-ink/50">
                      ENTRY NO. {inspecting.entryNo} · {inspecting.authorName}
                      {inspecting.partnerName ? ` → ${inspecting.partnerName}` : ""}
                    </p>
                    <h2 className="font-display text-3xl italic">
                      {activeRevision ? activeRevision.title : inspecting.title}
                    </h2>
                  </div>
                  <p className="font-mono text-[11px] uppercase text-ink/60">
                    {activeRevision ? activeRevision.place : inspecting.place}
                  </p>
                </header>

                <div className="space-y-5 text-lg leading-relaxed text-ink/90">
                  {(activeRevision ? activeRevision.body : inspecting.body)
                    .split("\n")
                    .filter((line) => line.trim().length > 0)
                    .map((line, index) => (
                      <p key={index}>{line}</p>
                    ))}
                </div>

                <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-ink/10 pt-6">
                  <div>
                    <div className="font-hand text-4xl text-ink/80">{inspecting.signature}</div>
                    <p className="mt-1 font-mono text-[10px] uppercase text-ink/50">
                      Margin note: {inspecting.marginalia}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {activeRevision && (
                      <button
                        type="button"
                        onClick={() => setViewingRevId(null)}
                        className="border border-oxblood px-4 py-1.5 font-mono text-[10px] uppercase tracking-widest text-oxblood hover:bg-oxblood hover:text-primary-foreground"
                      >
                        Current draft
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(inspecting)}
                      className="border border-oxblood/40 px-4 py-1.5 font-mono text-[10px] uppercase tracking-widest text-oxblood hover:bg-oxblood hover:text-primary-foreground"
                    >
                      Delete manuscript
                    </button>
                  </div>
                </footer>
              </PaperSheet>

              {/* Revision Timeline */}
              <div className="mt-4 border border-ink/12 bg-sheet p-5">
                <p className="mb-3 font-mono text-[10px] tracking-widest uppercase text-oxblood/75">
                  Revision Timeline ({inspecting.revisions.length})
                </p>
                <ul className="divide-y divide-ink/8">
                  {inspecting.revisions.map((rev) => {
                    const isViewing = activeRevision?.id === rev.id;
                    return (
                      <li
                        key={rev.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm"
                      >
                        <div className="min-w-0">
                          <span className="font-mono text-[10px] tabular-nums uppercase text-ink/50">
                            {longDate(rev.savedAt)}
                          </span>
                          <span className="mx-2 text-ink/30">·</span>
                          <span className="font-display italic">{rev.note}</span>
                          <span className="mx-2 text-ink/30">·</span>
                          <span className="font-mono text-[10px] uppercase text-ink/45">
                            {rev.savedBy}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setViewingRevId(isViewing ? null : rev.id)}
                            className="font-mono text-[10px] uppercase tracking-widest text-oxblood hover:underline"
                          >
                            {isViewing ? "Current" : "Inspect"}
                          </button>
                          {inspecting.revisions.length > 1 && (
                            <button
                              type="button"
                              disabled={deleteRevision.isPending}
                              onClick={async () => {
                                try {
                                  await deleteRevision.mutateAsync({
                                    data: { letterId: inspecting.id, revisionId: rev.id },
                                  });
                                  if (viewingRevId === rev.id) setViewingRevId(null);
                                  toast.success("Revision pruned");
                                } catch (err) {
                                  toast.error(
                                    err instanceof Error ? err.message : "Could not prune revision",
                                  );
                                }
                              }}
                              className="font-mono text-[10px] uppercase tracking-widest text-ink/55 hover:text-oxblood"
                            >
                              Prune
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={confirmDelete !== null}
        onOpenChange={(open) => !open && setConfirmDelete(null)}
      >
        <AlertDialogContent className="rounded-none border-ink/15 bg-sheet">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-2xl italic">
              Delete &ldquo;{confirmDelete?.title}&rdquo;?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the manuscript and all {confirmDelete?.revisions.length ?? 0}{" "}
              saved revisions from both writers&apos; notebooks.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-none">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-none bg-oxblood text-primary-foreground hover:bg-oxblood/90"
              onClick={async () => {
                if (!confirmDelete) return;
                try {
                  await deleteLetter.mutateAsync({ data: { letterId: confirmDelete.id } });
                  toast.success("Manuscript deleted");
                  setConfirmDelete(null);
                  setInspectingId(null);
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Could not delete manuscript");
                }
              }}
            >
              Delete manuscript
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  );
}
