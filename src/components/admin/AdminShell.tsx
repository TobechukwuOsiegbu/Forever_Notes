import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Menu, ShieldAlert, X } from "lucide-react";
import { useState, type MouseEvent, type ReactNode } from "react";

import { signOut as firebaseSignOut } from "firebase/auth";

import { ThemePicker } from "@/components/ledger/ThemePicker";
import { PaperSheet } from "@/components/ledger/PaperSheet";
import { auth } from "@/integrations/firebase/client";
import { APP_NAME } from "@/lib/letters";
import { isPlainLeftClick, triggerNotebookFlip } from "@/lib/page-flip";

const NAV_ITEMS = [
  { to: "/admin", label: "01. Overview", exact: true },
  { to: "/admin/users", label: "02. Writers", exact: false },
  { to: "/admin/pairs", label: "03. Pairings", exact: false },
  { to: "/admin/letters", label: "04. Manuscripts", exact: false },
  { to: "/admin/storage", label: "05. Portraits", exact: false },
  { to: "/admin/audit", label: "06. Seal Log", exact: false },
] as const;

export function AdminShell({
  sectionTitle,
  action,
  isLoading,
  error,
  children,
}: {
  sectionTitle: string;
  action?: ReactNode;
  isLoading?: boolean;
  error?: Error | null;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  function signOut() {
    triggerNotebookFlip(async () => {
      await queryClient.cancelQueries();
      queryClient.clear();
      await firebaseSignOut(auth);
      navigate({ to: "/auth", replace: true });
    }, "close");
  }

  function backToPov(event: MouseEvent<HTMLAnchorElement>) {
    if (!isPlainLeftClick(event)) return;
    event.preventDefault();
    triggerNotebookFlip(() => navigate({ to: "/pov" }), "backward");
  }

  function isActive(to: string, exact: boolean) {
    if (exact) return pathname === to || pathname === `${to}/`;
    return pathname === to || pathname.startsWith(`${to}/`);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-6">
      <div>
        <div className="border-b border-ink/12 pb-6">
          <Link
            to="/admin"
            className="block font-display text-2xl italic text-ink hover:text-oxblood"
          >
            {APP_NAME}
          </Link>
          <p className="mt-1 font-mono text-[10px] tracking-[0.2em] uppercase text-oxblood/75">
            Curator&apos;s Desk
          </p>
        </div>

        <nav aria-label="Admin sections" className="mt-6 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.to, item.exact);
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileNavOpen(false)}
                className={`block whitespace-nowrap px-3 py-2.5 font-mono text-xs tracking-wider transition-colors ${
                  active
                    ? "bg-ink/[0.05] text-oxblood underline decoration-oxblood/50 underline-offset-4"
                    : "text-ink/70 hover:bg-ink/[0.03] hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-ink/12 pt-5">
        <Link
          to="/pov"
          onClick={backToPov}
          className="block whitespace-nowrap px-3 py-2 font-mono text-[11px] uppercase tracking-widest text-ink/70 transition-colors hover:text-oxblood"
        >
          ← Back to My POV
        </Link>
        <button
          type="button"
          onClick={signOut}
          className="block w-full whitespace-nowrap px-3 py-2 text-left font-mono text-[11px] uppercase tracking-widest text-ink/50 transition-colors hover:text-oxblood"
        >
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen bg-paper text-ink selection:bg-oxblood/10 selection:text-oxblood">
      <div className="fixed inset-0 -z-10 drawer-grain pointer-events-none opacity-[0.04]" />

      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* Desktop bound spine */}
        <aside className="hidden border-r border-ink/12 bg-sheet/65 lg:sticky lg:top-0 lg:block lg:h-screen">
          {sidebarContent}
        </aside>

        {/* Mobile drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-ink/30 backdrop-blur-[1px]"
              onClick={() => setMobileNavOpen(false)}
            />
            <aside className="relative z-10 h-full w-72 border-r border-ink/15 bg-sheet shadow-sheet">
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setMobileNavOpen(false)}
                className="absolute right-4 top-4 p-2 text-ink/60 hover:text-oxblood"
              >
                <X className="size-4" />
              </button>
              {sidebarContent}
            </aside>
          </div>
        )}

        <div className="flex min-w-0 flex-col">
          {/* Top bar: single row, breadcrumb + theme/action */}
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-ink/12 bg-paper/90 px-4 backdrop-blur-sm sm:px-8 lg:px-10">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation"
                onClick={() => setMobileNavOpen(true)}
                className="inline-flex size-9 items-center justify-center border border-ink/15 text-ink/70 hover:border-oxblood hover:text-oxblood lg:hidden"
              >
                <Menu className="size-4" />
              </button>
              <nav
                aria-label="Breadcrumb"
                className="flex min-w-0 items-center gap-2 font-mono text-xs"
              >
                <Link
                  to="/admin"
                  className="hidden whitespace-nowrap uppercase tracking-widest text-ink/50 hover:text-oxblood sm:inline"
                >
                  Curator&apos;s Desk
                </Link>
                <span className="hidden text-ink/30 sm:inline" aria-hidden="true">
                  /
                </span>
                <span className="truncate uppercase tracking-widest text-ink">{sectionTitle}</span>
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              {action}
              <ThemePicker />
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-8 lg:px-10">
            {error ? (
              <div className="mx-auto max-w-xl py-8">
                <PaperSheet>
                  <div className="flex items-start gap-4">
                    <ShieldAlert className="mt-1 size-5 shrink-0 text-oxblood" aria-hidden="true" />
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-oxblood/80">
                        Restricted folio
                      </p>
                      <h1 className="mt-2 font-display text-3xl italic">Curator access required</h1>
                      <p className="mt-3 text-base leading-relaxed text-ink/75">
                        {error.message ||
                          "Only accounts with curator privileges may open this desk."}
                      </p>
                      <div className="mt-6 flex flex-wrap gap-3">
                        <Link
                          to="/pov"
                          className="bg-oxblood px-5 py-2.5 font-mono text-xs uppercase tracking-widest text-primary-foreground transition-transform hover:-translate-y-px"
                        >
                          Return to My POV
                        </Link>
                        <button
                          type="button"
                          onClick={signOut}
                          className="border border-ink/20 px-5 py-2.5 font-mono text-xs uppercase tracking-widest text-ink/75 transition-colors hover:border-oxblood hover:text-oxblood"
                        >
                          Switch account
                        </button>
                      </div>
                    </div>
                  </div>
                </PaperSheet>
              </div>
            ) : isLoading ? (
              <div className="space-y-6">
                <div className="h-10 w-64 animate-pulse bg-ink/8" />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[0, 1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className="h-28 animate-pulse border border-ink/10 bg-sheet/70"
                    />
                  ))}
                </div>
                <div className="h-80 animate-pulse border border-ink/10 bg-sheet/70" />
              </div>
            ) : (
              children
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
