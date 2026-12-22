import { createFileRoute } from "@tanstack/react-router";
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
import type { AdminPairRecord, AdminUserRecord } from "@/lib/admin-types";
import { NOTEBOOK_TITLE } from "@/lib/letters";
import { useAdminPairUsers, useAdminUnpairUsers, useAdminUsers } from "@/lib/use-admin";

const title = `Pairings — Curator's Desk — ${NOTEBOOK_TITLE}`;

export const Route = createFileRoute("/admin/pairs")({
  head: () => ({ meta: [{ title }] }),
  component: AdminPairsPage,
});

function AdminPairsPage() {
  const { data: users, isPending, error } = useAdminUsers();
  const pairUsers = useAdminPairUsers();
  const unpairUsers = useAdminUnpairUsers();

  const [userA, setUserA] = useState("");
  const [userB, setUserB] = useState("");
  const [confirmUnpair, setConfirmUnpair] = useState<AdminPairRecord | null>(null);

  const { pairs, unpaired } = useMemo(() => {
    const list = users ?? [];
    const byId = new Map(list.map((u) => [u.id, u]));
    const seen = new Set<string>();
    const pairList: AdminPairRecord[] = [];
    const unpairedList: AdminUserRecord[] = [];

    for (const user of list) {
      if (!user.partnerId) {
        unpairedList.push(user);
        continue;
      }
      const partner = byId.get(user.partnerId);
      if (!partner) {
        unpairedList.push(user);
        continue;
      }
      const key = [user.id, partner.id].sort().join(":");
      if (seen.has(key)) continue;
      seen.add(key);
      pairList.push({
        pairKey: key,
        userA: user,
        userB: partner,
        combinedLetters: user.letterCount + partner.letterCount,
        combinedRevisions: user.revisionCount + partner.revisionCount,
      });
    }

    return { pairs: pairList, unpaired: unpairedList };
  }, [users]);

  async function onBindPair(event: React.FormEvent) {
    event.preventDefault();
    if (!userA || !userB) return;
    try {
      await pairUsers.mutateAsync({ data: { userAId: userA, userBId: userB } });
      toast.success("Notebooks bound together");
      setUserA("");
      setUserB("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not bind notebooks");
    }
  }

  return (
    <AdminShell
      sectionTitle="Pairings"
      isLoading={isPending}
      error={error instanceof Error ? error : null}
    >
      <div className="animate-paper space-y-10">
        <header className="border-b border-ink/12 pb-6">
          <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-oxblood/75">
            Two-POV Volumes
          </p>
          <h1 className="mt-2 font-display text-4xl italic">Bound Couples &amp; Pairing Desk</h1>
          <p className="mt-2 max-w-2xl text-base text-ink/70">
            Bind two unpaired writers into a shared correspondence, or separate an existing volume.
          </p>
        </header>

        {/* Bind Two Writers */}
        <section className="paper-grain relative border border-ink/12 bg-sheet p-6 sm:p-8">
          <div className="border-b border-ink/10 pb-4">
            <p className="font-mono text-[10px] tracking-widest uppercase text-oxblood/75">
              Manual Binding
            </p>
            <h2 className="mt-1 font-display text-2xl italic">Pair two unpaired writers</h2>
          </div>

          {unpaired.length < 2 ? (
            <p className="mt-5 text-sm text-ink/60">
              At least two unpaired writers are needed to create a new binding ({unpaired.length}{" "}
              currently unpaired).
            </p>
          ) : (
            <form
              onSubmit={onBindPair}
              className="mt-6 grid grid-cols-1 items-end gap-4 md:grid-cols-[1fr_1fr_auto]"
            >
              <label className="block">
                <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-widest text-ink/55">
                  First writer
                </span>
                <select
                  value={userA}
                  onChange={(e) => setUserA(e.target.value)}
                  className="h-10 w-full border border-ink/20 bg-paper px-3 font-mono text-xs text-ink focus:border-oxblood focus:outline-none"
                >
                  <option value="">Select a writer…</option>
                  {unpaired
                    .filter((u) => u.id !== userB)
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.displayName} ({u.pairCode})
                      </option>
                    ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-widest text-ink/55">
                  Second writer
                </span>
                <select
                  value={userB}
                  onChange={(e) => setUserB(e.target.value)}
                  className="h-10 w-full border border-ink/20 bg-paper px-3 font-mono text-xs text-ink focus:border-oxblood focus:outline-none"
                >
                  <option value="">Select a writer…</option>
                  {unpaired
                    .filter((u) => u.id !== userA)
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.displayName} ({u.pairCode})
                      </option>
                    ))}
                </select>
              </label>

              <button
                type="submit"
                disabled={!userA || !userB || pairUsers.isPending}
                className="h-10 whitespace-nowrap bg-oxblood px-6 font-mono text-xs uppercase tracking-widest text-primary-foreground transition-transform hover:-translate-y-px disabled:opacity-40"
              >
                {pairUsers.isPending ? "Binding…" : "Bind notebooks"}
              </button>
            </form>
          )}
        </section>

        {/* Active Bound Couples */}
        <section className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-2xl italic">Bound Couples</h2>
            <span className="font-mono text-xs tabular-nums text-ink/55">
              {pairs.length} active {pairs.length === 1 ? "pair" : "pairs"}
            </span>
          </div>

          <div className="overflow-x-auto border border-ink/12 bg-sheet">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-ink/12 font-mono text-[10px] tracking-widest uppercase text-ink/50">
                  <th className="px-4 py-3 font-normal">Couple</th>
                  <th className="px-4 py-3 font-normal">Pairing Codes</th>
                  <th className="px-4 py-3 font-normal">Volume Titles</th>
                  <th className="px-4 py-3 text-right font-normal">Manuscripts</th>
                  <th className="px-4 py-3 text-right font-normal">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/8 text-sm">
                {pairs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-ink/50">
                      No bound couples yet.
                    </td>
                  </tr>
                ) : (
                  pairs.map((pair) => (
                    <tr key={pair.pairKey} className="transition-colors hover:bg-ink/[0.02]">
                      <td className="px-4 py-3.5 font-display text-xl italic">
                        {pair.userA.displayName} &amp; {pair.userB.displayName}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs tracking-widest text-oxblood">
                        {pair.userA.pairCode} · {pair.userB.pairCode}
                      </td>
                      <td className="max-w-xs truncate px-4 py-3.5 text-ink/75">
                        {pair.userA.notebookTitle} / {pair.userB.notebookTitle}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono text-xs tabular-nums text-ink/75">
                        {pair.combinedLetters} letters · {pair.combinedRevisions} rev
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setConfirmUnpair(pair)}
                          className="font-mono text-[10px] uppercase tracking-widest text-oxblood hover:underline"
                        >
                          Separate →
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Unpaired Queue */}
        <section className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-2xl italic">Unpaired Writers</h2>
            <span className="font-mono text-xs tabular-nums text-ink/55">
              {unpaired.length} waiting
            </span>
          </div>

          <div className="overflow-x-auto border border-ink/12 bg-sheet">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-ink/12 font-mono text-[10px] tracking-widest uppercase text-ink/50">
                  <th className="px-4 py-3 font-normal">Writer</th>
                  <th className="px-4 py-3 font-normal">Pair Code</th>
                  <th className="px-4 py-3 font-normal">Notebook</th>
                  <th className="px-4 py-3 text-right font-normal">Filed Drafts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/8 text-sm">
                {unpaired.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-ink/50">
                      Every registered writer is currently paired.
                    </td>
                  </tr>
                ) : (
                  unpaired.map((u) => (
                    <tr key={u.id} className="transition-colors hover:bg-ink/[0.02]">
                      <td className="px-4 py-3 font-display text-lg italic">{u.displayName}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs tracking-widest text-oxblood">
                        {u.pairCode}
                      </td>
                      <td className="px-4 py-3 text-ink/75">{u.notebookTitle}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs tabular-nums text-ink/75">
                        {u.letterCount}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <AlertDialog
        open={confirmUnpair !== null}
        onOpenChange={(open) => !open && setConfirmUnpair(null)}
      >
        <AlertDialogContent className="rounded-none border-ink/15 bg-sheet">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-2xl italic">
              Separate {confirmUnpair?.userA.displayName} &amp; {confirmUnpair?.userB.displayName}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Neither writer will see the other&apos;s POV until they pair again. Their existing
              letters remain intact.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-none">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-none bg-oxblood text-primary-foreground hover:bg-oxblood/90"
              onClick={async () => {
                if (!confirmUnpair) return;
                try {
                  await unpairUsers.mutateAsync({ data: { userId: confirmUnpair.userA.id } });
                  toast.success("Notebooks separated");
                  setConfirmUnpair(null);
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Could not separate pair");
                }
              }}
            >
              Separate notebooks
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  );
}
