import { createFileRoute } from "@tanstack/react-router";
import { ImageOff } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { AdminShell } from "@/components/admin/AdminShell";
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
import type { AdminStorageItem } from "@/lib/admin-types";
import { NOTEBOOK_TITLE } from "@/lib/letters";
import { useAdminDeleteStorage, useAdminStorage } from "@/lib/use-admin";

const title = `Portraits — Curator's Desk — ${NOTEBOOK_TITLE}`;

export const Route = createFileRoute("/admin/storage")({
  head: () => ({ meta: [{ title }] }),
  component: AdminStoragePage,
});

type FilterMode = "all" | "bound" | "orphaned";

function AdminStoragePage() {
  const { data: items, isPending, error } = useAdminStorage();
  const deleteStorage = useAdminDeleteStorage();

  const [filter, setFilter] = useState<FilterMode>("all");
  const [confirmPurge, setConfirmPurge] = useState<AdminStorageItem | null>(null);

  const filtered = useMemo(() => {
    const list = items ?? [];
    if (filter === "bound") return list.filter((i) => !i.isOrphaned);
    if (filter === "orphaned") return list.filter((i) => i.isOrphaned);
    return list;
  }, [items, filter]);

  const orphanedCount = useMemo(() => (items ?? []).filter((i) => i.isOrphaned).length, [items]);

  return (
    <AdminShell
      sectionTitle="Portraits"
      isLoading={isPending}
      error={error instanceof Error ? error : null}
    >
      <div className="animate-paper space-y-8">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/12 pb-6">
          <div>
            <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-oxblood/75">
              Avatars Bucket
            </p>
            <h1 className="mt-2 font-display text-4xl italic">Portrait Plates</h1>
            <p className="mt-2 text-base text-ink/70">
              Review uploaded writer portraits and clear orphaned files from private storage.
            </p>
          </div>
          <p className="font-mono text-xs tabular-nums text-ink/55">
            {(items ?? []).length} plates · {orphanedCount} orphaned
          </p>
        </header>

        <div className="flex flex-wrap items-center gap-1 border border-ink/12 bg-sheet p-1 sm:w-fit">
          {(
            [
              ["all", "All Plates"],
              ["bound", "Bound to Writer"],
              ["orphaned", "Orphaned"],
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

        {filtered.length === 0 ? (
          <div className="border border-dashed border-ink/20 bg-sheet p-12 text-center">
            <p className="font-display text-2xl italic text-ink/60">No portrait plates here</p>
            <p className="mt-2 text-sm text-ink/45">
              Uploaded writer portraits appear in this gallery once saved.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => (
              <div
                key={item.path}
                className="paper-grain relative flex flex-col justify-between border border-ink/12 bg-sheet p-5"
              >
                <div>
                  <div className="flex aspect-[4/3] items-center justify-center overflow-hidden border border-ink/10 bg-paper">
                    {item.url ? (
                      <img
                        src={item.url}
                        alt={item.ownerName ? `${item.ownerName} portrait` : item.name}
                        referrerPolicy="no-referrer"
                        className="size-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-ink/40">
                        <ImageOff className="size-6" aria-hidden="true" />
                        <span className="font-mono text-[10px] uppercase tracking-widest">
                          Preview unavailable
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4">
                    <p className="font-display text-xl italic">
                      {item.ownerName ?? "Unclaimed plate"}
                    </p>
                    <p className="mt-1 truncate font-mono text-[10px] text-ink/55">{item.path}</p>
                    <p className="mt-1 font-mono text-[10px] tabular-nums text-ink/45">
                      {item.isOrphaned ? "Orphaned asset" : "Active profile portrait"} ·{" "}
                      {item.createdAt.slice(0, 10)}
                    </p>
                  </div>
                </div>

                <div className="mt-5 border-t border-ink/10 pt-3 text-right">
                  <button
                    type="button"
                    onClick={() => setConfirmPurge(item)}
                    className="font-mono text-[10px] uppercase tracking-widest text-oxblood hover:underline"
                  >
                    Purge plate →
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <AlertDialog
        open={confirmPurge !== null}
        onOpenChange={(open) => !open && setConfirmPurge(null)}
      >
        <AlertDialogContent className="rounded-none border-ink/15 bg-sheet">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-2xl italic">
              Purge portrait plate?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This removes <span className="font-mono text-xs">{confirmPurge?.path}</span> from
              storage
              {confirmPurge?.ownerName ? ` and clears ${confirmPurge.ownerName}'s avatar` : ""}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-none">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-none bg-oxblood text-primary-foreground hover:bg-oxblood/90"
              onClick={async () => {
                if (!confirmPurge) return;
                try {
                  await deleteStorage.mutateAsync({ data: { path: confirmPurge.path } });
                  toast.success("Portrait plate purged");
                  setConfirmPurge(null);
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Could not purge asset");
                }
              }}
            >
              Purge permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  );
}
