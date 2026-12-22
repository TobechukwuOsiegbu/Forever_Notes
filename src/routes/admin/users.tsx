import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { AdminRole, AdminUserRecord } from "@/lib/admin-types";
import { NOTEBOOK_TITLE } from "@/lib/letters";
import { useAdminUsers, useDeleteAdminUser, useUpdateAdminUser } from "@/lib/use-admin";

const title = `Writers — Curator's Desk — ${NOTEBOOK_TITLE}`;

export const Route = createFileRoute("/admin/users")({
  head: () => ({ meta: [{ title }] }),
  component: AdminUsersPage,
});

type FilterMode = "all" | "paired" | "unpaired" | "admins" | "suspended";

function AdminUsersPage() {
  const { data: users, isPending, error } = useAdminUsers();
  const updateUser = useUpdateAdminUser();
  const deleteUser = useDeleteAdminUser();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterMode>("all");
  const [selected, setSelected] = useState<AdminUserRecord | null>(null);
  const [editName, setEditName] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editTagline, setEditTagline] = useState("");
  const [editRole, setEditRole] = useState<AdminRole>("user");
  const [confirmDelete, setConfirmDelete] = useState<AdminUserRecord | null>(null);

  const filtered = useMemo(() => {
    const list = users ?? [];
    const q = query.trim().toLowerCase();
    return list.filter((u) => {
      if (filter === "paired" && !u.partnerId) return false;
      if (filter === "unpaired" && u.partnerId) return false;
      if (filter === "admins" && u.role !== "admin") return false;
      if (filter === "suspended" && !u.isSuspended) return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.pairCode.toLowerCase().includes(q) ||
        u.notebookTitle.toLowerCase().includes(q)
      );
    });
  }, [users, query, filter]);

  function openDossier(user: AdminUserRecord) {
    setSelected(user);
    setEditName(user.displayName);
    setEditTitle(user.notebookTitle);
    setEditTagline(user.notebookTagline);
    setEditRole(user.role);
  }

  async function saveDossier(event: React.FormEvent) {
    event.preventDefault();
    if (!selected) return;
    try {
      const updated = await updateUser.mutateAsync({
        data: {
          userId: selected.id,
          displayName: editName,
          notebookTitle: editTitle,
          notebookTagline: editTagline,
          role: editRole,
        },
      });
      setSelected(updated);
      toast.success(`Updated ${updated.displayName}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update writer");
    }
  }

  return (
    <AdminShell
      sectionTitle="Writers"
      isLoading={isPending}
      error={error instanceof Error ? error : null}
    >
      <div className="animate-paper space-y-8">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/12 pb-6">
          <div>
            <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-oxblood/75">
              Registered Accounts
            </p>
            <h1 className="mt-2 font-display text-4xl italic">Writers Directory</h1>
          </div>
          <p className="font-mono text-xs tabular-nums text-ink/55">
            {filtered.length} of {(users ?? []).length} writers shown
          </p>
        </header>

        {/* Search + Filter Controls */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative block w-full sm:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-ink/40"
              aria-hidden="true"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, email, code, or title…"
              className="h-10 w-full border border-ink/15 bg-sheet pl-9 pr-3 text-sm placeholder:text-ink/40 focus:border-oxblood focus:outline-none"
            />
          </label>

          <div className="flex flex-wrap items-center gap-1 border border-ink/12 bg-sheet p-1">
            {(
              [
                ["all", "All"],
                ["paired", "Paired"],
                ["unpaired", "Unpaired"],
                ["admins", "Curators"],
                ["suspended", "Suspended"],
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

        {/* High-density Ledger Table */}
        <div className="overflow-x-auto border border-ink/12 bg-sheet">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-ink/12 font-mono text-[10px] tracking-widest uppercase text-ink/50">
                <th className="px-4 py-3 font-normal">Writer</th>
                <th className="px-4 py-3 font-normal">Code</th>
                <th className="px-4 py-3 font-normal">Partner</th>
                <th className="px-4 py-3 font-normal">Notebook</th>
                <th className="px-4 py-3 text-right font-normal">Entries</th>
                <th className="px-4 py-3 font-normal">Standing</th>
                <th className="px-4 py-3 text-right font-normal">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/8 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-ink/50">
                    No writers match that filter.
                  </td>
                </tr>
              ) : (
                filtered.map((user) => (
                  <tr key={user.id} className="transition-colors hover:bg-ink/[0.02]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-ink/5 ring-1 ring-ink/15">
                          {user.avatarUrl ? (
                            <img
                              src={user.avatarUrl}
                              alt={user.displayName}
                              referrerPolicy="no-referrer"
                              className="size-full object-cover"
                            />
                          ) : (
                            <span className="font-hand text-xl text-ink/70">{user.initial}</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-display text-lg italic leading-tight">
                            {user.displayName}
                          </p>
                          <p className="truncate font-mono text-[10px] text-ink/50">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs tracking-widest text-oxblood">
                      {user.pairCode}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-ink/75">
                      {user.partnerName ?? <span className="text-ink/40">Unpaired</span>}
                    </td>
                    <td className="max-w-[200px] truncate px-4 py-3 font-display italic text-ink/80">
                      {user.notebookTitle}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs tabular-nums text-ink/75">
                      {user.letterCount} / {user.revisionCount} rev
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[10px] uppercase tracking-wider text-ink/65">
                      {user.role === "admin" ? "Curator" : "Writer"}
                      {user.isSuspended ? " · Suspended" : ""}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openDossier(user)}
                        className="font-mono text-[10px] uppercase tracking-widest text-oxblood hover:underline"
                      >
                        Dossier →
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Writer Dossier Dialog */}
      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-xl rounded-none border-ink/15 bg-sheet p-6 shadow-sheet sm:p-8">
          {selected && (
            <>
              <DialogHeader className="border-b border-ink/10 pb-4">
                <DialogTitle className="font-display text-3xl italic">
                  {selected.displayName}
                </DialogTitle>
                <DialogDescription className="font-mono text-[11px] text-ink/55">
                  {selected.email} · Pair code {selected.pairCode} · Joined{" "}
                  {selected.createdAt.slice(0, 10)}
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={saveDossier} className="mt-4 space-y-5">
                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-ink/50">
                    Display name / signature
                  </span>
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    required
                    className="w-full border-b border-ink/20 bg-transparent pb-1.5 font-hand text-3xl text-ink focus:border-oxblood focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-ink/50">
                    Notebook title
                  </span>
                  <input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full border-b border-ink/20 bg-transparent pb-1.5 font-display text-xl italic focus:border-oxblood focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-ink/50">
                    Cover tagline
                  </span>
                  <input
                    value={editTagline}
                    onChange={(e) => setEditTagline(e.target.value)}
                    className="w-full border-b border-ink/20 bg-transparent pb-1.5 text-sm focus:border-oxblood focus:outline-none"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink/10 pt-4">
                  <label className="flex items-center gap-3">
                    <span className="font-mono text-[10px] uppercase tracking-widest text-ink/55">
                      Role
                    </span>
                    <select
                      value={editRole}
                      onChange={(e) => setEditRole(e.target.value as AdminRole)}
                      className="border border-ink/20 bg-paper px-3 py-1.5 font-mono text-xs uppercase text-ink focus:border-oxblood focus:outline-none"
                    >
                      <option value="user">Writer</option>
                      <option value="admin">Curator (Admin)</option>
                    </select>
                  </label>

                  <button
                    type="submit"
                    disabled={updateUser.isPending}
                    className="bg-oxblood px-5 py-2 font-mono text-xs uppercase tracking-widest text-primary-foreground transition-transform hover:-translate-y-px disabled:opacity-40"
                  >
                    {updateUser.isPending ? "Saving…" : "Save changes"}
                  </button>
                </div>
              </form>

              <div className="mt-6 flex flex-wrap gap-2 border-t border-ink/10 pt-5">
                <button
                  type="button"
                  disabled={updateUser.isPending}
                  onClick={async () => {
                    const updated = await updateUser.mutateAsync({
                      data: { userId: selected.id, regeneratePairCode: true },
                    });
                    setSelected(updated);
                    toast.success(`New pairing code: ${updated.pairCode}`);
                  }}
                  className="border border-ink/20 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-ink/75 hover:border-oxblood hover:text-oxblood"
                >
                  Regenerate code
                </button>

                {selected.avatarPath && (
                  <button
                    type="button"
                    disabled={updateUser.isPending}
                    onClick={async () => {
                      const updated = await updateUser.mutateAsync({
                        data: { userId: selected.id, clearAvatar: true },
                      });
                      setSelected(updated);
                      toast.success("Portrait cleared");
                    }}
                    className="border border-ink/20 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-ink/75 hover:border-oxblood hover:text-oxblood"
                  >
                    Clear portrait
                  </button>
                )}

                <button
                  type="button"
                  disabled={updateUser.isPending}
                  onClick={async () => {
                    const updated = await updateUser.mutateAsync({
                      data: { userId: selected.id, isSuspended: !selected.isSuspended },
                    });
                    setSelected(updated);
                    toast.success(
                      updated.isSuspended ? "Writer suspended" : "Writer access restored",
                    );
                  }}
                  className="border border-ink/20 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-ink/75 hover:border-oxblood hover:text-oxblood"
                >
                  {selected.isSuspended ? "Restore account" : "Suspend account"}
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmDelete(selected)}
                  className="ml-auto border border-oxblood/40 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-oxblood hover:bg-oxblood hover:text-primary-foreground"
                >
                  Delete writer
                </button>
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
              Remove {confirmDelete?.displayName}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes their profile, manuscripts, and revision history, and unpairs
              their partner if bound.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-none">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-none bg-oxblood text-primary-foreground hover:bg-oxblood/90"
              onClick={async () => {
                if (!confirmDelete) return;
                try {
                  await deleteUser.mutateAsync({ data: { userId: confirmDelete.id } });
                  toast.success(`Removed ${confirmDelete.displayName}`);
                  setConfirmDelete(null);
                  setSelected(null);
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Could not delete writer");
                }
              }}
            >
              Delete permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  );
}
