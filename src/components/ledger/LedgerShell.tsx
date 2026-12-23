import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import type { MouseEvent, ReactNode } from "react";

import { signOut as firebaseSignOut } from "firebase/auth";

import { auth } from "@/integrations/firebase/client";
import { APP_NAME, excerpt, groupBySeason, shortDate, type Letter } from "@/lib/letters";
import { getFlipDirection, isPlainLeftClick, triggerNotebookFlip } from "@/lib/page-flip";
import { useNotebook } from "@/lib/use-notebook";
import { NotificationBell } from "./NotificationBell";
import { ThemePicker } from "./ThemePicker";

export function LedgerShell({
  children,
  letters,
  activeId,
  basePath,
  volume,
  indexLabel,
  emptyIndex,
  notebookTitle,
}: {
  children: ReactNode;
  letters: Letter[];
  activeId?: string | undefined;
  basePath: "/pov" | "/theirs";
  volume: string;
  indexLabel: string;
  emptyIndex: string;
  notebookTitle?: string | undefined;
}) {
  const groups = groupBySeason(letters);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const queryClient = useQueryClient();
  const { data: notebook } = useNotebook();
  const isAdmin = notebook?.profile?.role === "admin";

  function handleNavFlip(
    to: "/pov" | "/theirs" | "/pairing" | "/settings" | "/admin" | "/pov/new",
  ) {
    return (event: MouseEvent<HTMLAnchorElement>) => {
      if (!isPlainLeftClick(event)) return;
      const current = pathname.replace(/\/+$/, "") || "/";
      if (current === to) return;
      event.preventDefault();
      triggerNotebookFlip(() => navigate({ to }), getFlipDirection(current, to));
    };
  }

  function signOut() {
    triggerNotebookFlip(async () => {
      await queryClient.cancelQueries();
      queryClient.clear();
      await firebaseSignOut(auth);
      navigate({ to: "/auth", replace: true });
    }, "close");
  }

  return (
    <div className="min-h-screen bg-paper px-4 py-6 text-ink selection:bg-oxblood/10 selection:text-oxblood sm:px-12 sm:py-12">
      <div className="fixed inset-0 -z-10 drawer-grain pointer-events-none opacity-[0.04]" />

      <nav className="mx-auto mb-10 max-w-4xl border-b border-ink/15 pb-5 sm:mb-24 sm:pb-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-4 sm:flex sm:items-baseline sm:justify-between">
          <div className="min-w-0">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-4 gap-y-1 sm:gap-8">
              <Link
                to="/pov"
                onClick={handleNavFlip("/pov")}
                className="break-words font-display text-xl font-semibold uppercase leading-tight hover:text-oxblood sm:text-2xl"
              >
                {notebookTitle?.trim() || APP_NAME}
              </Link>
            </div>
            <div className="mt-1 flex min-w-0 flex-wrap gap-x-3 font-mono text-[9px] tracking-widest uppercase text-ink/45 sm:text-[10px]">
              <span className="font-mono text-[10px] tracking-widest uppercase text-ink/35">
                {APP_NAME}
              </span>
              <span className="min-w-0 break-words font-mono text-[10px] tracking-widest uppercase text-ink/50">
                {volume}
              </span>
            </div>
          </div>
          <div className="col-start-2 row-start-1 flex gap-2 justify-self-end sm:ml-4 sm:shrink-0">
            <NotificationBell />
            <ThemePicker />
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-x-5 text-sm font-medium tracking-widest uppercase sm:ml-auto sm:flex sm:flex-wrap sm:items-center sm:justify-end sm:gap-6">
          <Link
            to="/pov"
            onClick={handleNavFlip("/pov")}
            className="nav-ink flex min-h-11 items-center border-t border-ink/10 py-2 transition-colors hover:text-oxblood sm:min-h-0 sm:border-0 sm:py-0"
            activeProps={{ className: "text-oxblood" }}
          >
            My POV
          </Link>
          <Link
            to="/theirs"
            onClick={handleNavFlip("/theirs")}
            className="nav-ink flex min-h-11 items-center border-t border-ink/10 py-2 transition-colors hover:text-oxblood sm:min-h-0 sm:border-0 sm:py-0"
            activeProps={{ className: "text-oxblood" }}
          >
            Their POV
          </Link>
          <Link
            to="/pairing"
            onClick={handleNavFlip("/pairing")}
            className="nav-ink flex min-h-11 items-center border-t border-ink/10 py-2 transition-colors hover:text-oxblood sm:min-h-0 sm:border-0 sm:py-0"
            activeProps={{ className: "text-oxblood" }}
          >
            Pairing
          </Link>
          <Link
            to="/settings"
            onClick={handleNavFlip("/settings")}
            className="nav-ink flex min-h-11 items-center border-t border-ink/10 py-2 transition-colors hover:text-oxblood sm:min-h-0 sm:border-0 sm:py-0"
            activeProps={{ className: "text-oxblood" }}
          >
            Settings
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              onClick={handleNavFlip("/admin")}
              className="nav-ink flex min-h-11 items-center border-t border-ink/10 py-2 transition-colors hover:text-oxblood sm:min-h-0 sm:border-0 sm:py-0"
              activeProps={{ className: "text-oxblood" }}
            >
              Console
            </Link>
          )}
          {basePath === "/pov" && (
            <Link
              to="/pov/new"
              onClick={handleNavFlip("/pov/new")}
              className="nav-ink flex min-h-11 items-center border-t border-ink/10 py-2 text-oxblood transition-opacity hover:opacity-70 sm:min-h-0 sm:border-0 sm:py-0"
            >
              + New Draft
            </Link>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={signOut}
            className="nav-ink h-auto min-h-11 justify-start rounded-none border-t border-ink/10 px-0 py-2 text-left text-sm font-medium tracking-widest uppercase text-ink/50 transition-colors hover:bg-transparent hover:text-oxblood sm:min-h-0 sm:border-0 sm:py-0"
          >
            Sign out
          </Button>
        </div>
      </nav>

      <main className="mx-auto grid max-w-4xl grid-cols-1 gap-8 lg:grid-cols-[280px_1fr] lg:gap-20">
        <aside className="animate-paper hidden space-y-12 lg:block">
          <h2 className="font-mono text-[10px] tracking-[0.2em] uppercase text-oxblood/70">
            {indexLabel}
          </h2>
          {letters.length === 0 && <p className="text-sm text-ink/60">{emptyIndex}</p>}
          {groups.map((group) => (
            <section key={group.label}>
              <h3 className="mb-8 font-mono text-[10px] tracking-[0.2em] uppercase text-ink/40">
                {group.label}
              </h3>
              <div className="space-y-8">
                {group.letters.map((letter) => {
                  const isActive = letter.id === activeId;
                  return (
                    <Link
                      key={letter.id}
                      to={basePath === "/pov" ? "/pov/$id" : "/theirs/$id"}
                      params={{ id: letter.id }}
                      className={`group block transition-opacity ${
                        isActive ? "opacity-100" : "opacity-60 hover:opacity-100"
                      }`}
                    >
                      <div
                        className={`mb-1 font-mono text-[10px] ${
                          isActive ? "text-oxblood" : "text-ink/50"
                        }`}
                      >
                        {shortDate(letter.writtenAt)}
                      </div>
                      <h4 className="font-display text-lg leading-tight italic group-hover:underline">
                        {letter.title}
                      </h4>
                      <p className="mt-1 line-clamp-1 text-sm text-ink/70">
                        {excerpt(letter.body)}
                      </p>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </aside>

        <aside className="animate-paper lg:hidden">
          <details className="border-y border-ink/15 py-3">
            <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between font-mono text-[10px] tracking-[0.2em] uppercase text-oxblood/80 [&::-webkit-details-marker]:hidden">
              <span>
                {indexLabel} · {letters.length}
              </span>
              <span aria-hidden>+</span>
            </summary>
            {letters.length === 0 ? (
              <p className="pb-2 pt-3 text-sm text-ink/60">{emptyIndex}</p>
            ) : (
              <div className="space-y-6 pb-3 pt-4">
                {groups.map((group) => (
                  <section key={group.label}>
                    <h3 className="mb-3 font-mono text-[10px] tracking-[0.2em] uppercase text-ink/40">
                      {group.label}
                    </h3>
                    <div className="space-y-4">
                      {group.letters.map((letter) => (
                        <Link
                          key={letter.id}
                          to={basePath === "/pov" ? "/pov/$id" : "/theirs/$id"}
                          params={{ id: letter.id }}
                          className="block min-w-0 border-l border-ink/15 pl-3 transition-colors hover:border-oxblood"
                        >
                          <span className="font-mono text-[10px] text-ink/50">
                            {shortDate(letter.writtenAt)}
                          </span>
                          <span className="mt-0.5 block break-words font-display text-lg italic">
                            {letter.title}
                          </span>
                          <span className="mt-0.5 block line-clamp-1 text-sm text-ink/70">
                            {excerpt(letter.body)}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </details>
        </aside>

        {children}
      </main>
    </div>
  );
}
