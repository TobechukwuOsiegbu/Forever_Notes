import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { useNotifications } from "@/lib/use-notifications";
import { ReplyBox } from "./ReplyBox";
import { PaperSheet } from "./PaperSheet";
import { longDate, type Letter } from "@/lib/letters";

export function LetterView({ letter, readOnly = false }: { letter: Letter; readOnly?: boolean }) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  const { markSeen } = useNotifications();
  useEffect(() => {
    if (readOnly) markSeen([letter]);
  });
  const shown = viewing ? letter.revisions.find((r) => r.id === viewing) : null;

  return (
    <article className="animate-paper relative [animation-delay:150ms]">
      <div className="absolute -right-36 top-0 hidden w-28 xl:block">
        <div className="mb-2 -rotate-12 font-hand text-2xl text-oxblood/70">
          {letter.marginalia}
        </div>
        <div className="font-mono text-[9px] leading-relaxed uppercase text-ink/40">
          {letter.editedAt ? `WRITTEN ${longDate(letter.editedAt).toUpperCase()}` : "Never revised"}
        </div>
      </div>

      <PaperSheet>
        <header className="mb-12 flex flex-wrap items-end justify-between gap-4 border-b border-ink/10 pb-8">
          <div>
            <p className="mb-2 font-mono text-[11px] tracking-widest uppercase text-ink/50">
              ENTRY NO. {letter.entryNo}
            </p>
            <h1 className="break-words text-balance font-display text-3xl italic sm:text-4xl">
              {shown ? shown.title : letter.title}
            </h1>
          </div>
          <p className="font-mono text-[11px] uppercase text-ink/60">
            {shown ? shown.place : letter.place}
          </p>
        </header>

        <div className="space-y-6 text-lg leading-relaxed text-ink/90 sm:space-y-8 sm:text-xl">
          {(shown ? shown.body : letter.body)
            .split("\n")
            .filter((line) => line.trim().length > 0)
            .map((line, index) => (
              <p key={index}>{line}</p>
            ))}
        </div>

        {shown ? (
          <footer className="mt-20 flex flex-wrap items-center justify-between gap-4 border-t border-ink/10 pt-12">
            <p className="font-mono text-[11px] uppercase tracking-widest text-ink/50">
              Reading revision from {longDate(shown.savedAt)} — {shown.note}
            </p>
            <button
              type="button"
              onClick={() => setViewing(null)}
              className="px-5 py-2 font-mono text-xs tracking-widest uppercase text-oxblood ring-1 ring-oxblood transition-colors hover:bg-oxblood hover:text-primary-foreground"
            >
              Return to current
            </button>
          </footer>
        ) : (
          <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-ink/10 pt-8 sm:mt-20 sm:gap-6 sm:pt-12">
            <div className="pt-4 font-hand text-5xl text-ink/80">{letter.signature}</div>
            <div className="flex min-w-0 flex-wrap items-center gap-3 sm:gap-4">
              {readOnly ? (
                <span className="font-mono text-[10px] uppercase tracking-widest text-ink/40">
                  Written for you
                </span>
              ) : (
                <Link
                  to="/pov/$id/edit"
                  params={{ id: letter.id }}
                  className="px-5 py-2 text-xs font-medium tracking-widest uppercase text-oxblood ring-1 ring-oxblood transition-all hover:bg-oxblood hover:text-primary-foreground"
                >
                  Edit manuscript
                </Link>
              )}
              <div className="flex size-12 items-center justify-center rounded-full bg-oxblood shadow-lg">
                <div className="flex size-10 items-center justify-center rounded-full border border-primary-foreground/25">
                  <span className="font-display text-lg font-bold text-primary-foreground">
                    {letter.initial}
                  </span>
                </div>
              </div>
            </div>
          </footer>
        )}
      </PaperSheet>

      <div className="mt-8 flex items-center gap-3 sm:mt-12 sm:gap-8">
        <div className="h-px flex-1 bg-ink/15" />
        <button
          type="button"
          onClick={() => setHistoryOpen((open) => !open)}
          className="flex min-w-0 flex-wrap justify-center gap-x-3 gap-y-1 text-center font-mono text-[10px] uppercase text-ink/60 transition-colors hover:text-oxblood sm:gap-x-6"
        >
          <span>
            Revision {String(letter.revisions.length).padStart(2, "0")}:{" "}
            {letter.revisions[0]?.note ?? "Initial draft"}
          </span>
          <span className="text-ink/30">—</span>
          <span>{historyOpen ? "Close history" : "Open history"}</span>
        </button>
        <div className="h-px flex-1 bg-ink/15" />
      </div>

      {historyOpen && (
        <ul className="mt-8 space-y-4 border-l border-ink/15 pl-6">
          {letter.revisions.map((revision) => (
            <li key={revision.id} className="flex flex-wrap items-baseline gap-4">
              <span className="font-mono text-[10px] uppercase text-ink/50">
                {longDate(revision.savedAt)}
              </span>
              <span className="font-display text-lg italic">{revision.note}</span>
              <span className="font-mono text-[10px] uppercase text-ink/40">
                saved by {revision.savedBy}
              </span>
              <button
                type="button"
                onClick={() => setViewing(revision.id)}
                className="font-mono text-[10px] uppercase tracking-widest text-oxblood hover:underline"
              >
                Read
              </button>
            </li>
          ))}
        </ul>
      )}
      <ReplyBox key={letter.id} letterId={letter.id} />
    </article>
  );
}
