import { useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { PaperSheet } from "./PaperSheet";

export type EditorDraft = {
  title: string;
  place: string;
  body: string;
  signature: string;
  note: string;
};

export function LetterEditor({
  heading,
  initial,
  saveLabel,
  onSave,
  onDiscard,
  onDelete,
  isDeleting = false,
}: {
  heading: string;
  initial: EditorDraft;
  saveLabel: string;
  onSave: (draft: EditorDraft) => void;
  onDiscard: () => void;
  onDelete?: () => void;
  isDeleting?: boolean;
}) {
  const [draft, setDraft] = useState<EditorDraft>(initial);
  const set = (key: keyof EditorDraft, value: string) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  return (
    <article className="animate-paper relative [animation-delay:150ms]">
      <div className="absolute -right-36 top-0 hidden w-28 xl:block">
        <div className="mb-2 -rotate-12 font-hand text-2xl text-oxblood/70">In hand</div>
        <div className="font-mono text-[9px] leading-relaxed uppercase text-ink/40">
          Nothing is kept until you set it down
        </div>
      </div>

      <PaperSheet>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSave(draft);
          }}
        >
          <header className="mb-12 border-b border-ink/10 pb-8">
            <p className="mb-2 font-mono text-[11px] tracking-widest uppercase text-ink/50">
              {heading}
            </p>
            <input
              value={draft.title}
              onChange={(event) => set("title", event.target.value)}
              placeholder="Give this letter a title"
              className="w-full bg-transparent font-display text-3xl italic placeholder:text-ink/30 focus:outline-none sm:text-4xl"
            />
            <input
              value={draft.place}
              onChange={(event) => set("place", event.target.value)}
              placeholder="Where are you writing from?"
              className="mt-4 w-full bg-transparent font-mono text-[11px] uppercase text-ink/60 placeholder:text-ink/30 focus:outline-none"
            />
          </header>

          <textarea
            value={draft.body}
            onChange={(event) => set("body", event.target.value)}
            rows={16}
            placeholder="My dearest…"
            className="w-full resize-none bg-transparent text-lg leading-relaxed text-ink/90 placeholder:text-ink/30 focus:outline-none sm:text-xl"
          />

          <footer className="mt-16 space-y-8 border-t border-ink/10 pt-12">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <label className="block">
                <span className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-ink/50">
                  Signed
                </span>
                <input
                  value={draft.signature}
                  onChange={(event) => set("signature", event.target.value)}
                  placeholder="Your name"
                  className="w-full max-w-64 bg-transparent font-hand text-5xl text-ink/80 placeholder:text-ink/30 focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-ink/50">
                  Margin note
                </span>
                <input
                  value={draft.note}
                  onChange={(event) => set("note", event.target.value)}
                  placeholder="What changed?"
                  className="w-full max-w-64 border-b border-ink/15 bg-transparent pb-1 font-mono text-xs uppercase text-ink/70 placeholder:text-ink/30 focus:outline-none"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="submit"
                disabled={isDeleting}
                className="bg-oxblood px-6 py-2 text-xs font-medium tracking-widest uppercase text-primary-foreground transition-transform hover:-translate-y-px disabled:opacity-50"
              >
                {saveLabel}
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={onDiscard}
                className="px-5 py-2 text-xs font-medium tracking-widest uppercase text-ink/60 transition-colors hover:text-oxblood disabled:opacity-50"
              >
                Discard
              </button>
              {onDelete && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <button
                      type="button"
                      disabled={isDeleting}
                      className="ml-auto border border-oxblood/30 px-5 py-2 text-xs font-medium tracking-widest uppercase text-oxblood transition-colors hover:border-oxblood hover:bg-oxblood hover:text-primary-foreground disabled:opacity-50"
                    >
                      {isDeleting ? "Deleting…" : "Delete"}
                    </button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="rounded-none border-ink/15 bg-sheet text-ink">
                    <AlertDialogHeader>
                      <AlertDialogTitle className="font-display text-2xl italic font-normal">
                        Delete this letter?
                      </AlertDialogTitle>
                      <AlertDialogDescription className="text-ink/70">
                        This permanently removes the letter, its revision history, and any replies.
                        This cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="gap-2 sm:space-x-0">
                      <AlertDialogCancel className="rounded-none border-ink/20 bg-transparent font-mono text-xs tracking-widest uppercase text-ink/70 hover:bg-ink/5 hover:text-ink">
                        Cancel
                      </AlertDialogCancel>
                      <AlertDialogAction
                        onClick={onDelete}
                        className="rounded-none bg-oxblood font-mono text-xs tracking-widest uppercase text-primary-foreground hover:bg-oxblood/90"
                      >
                        Delete letter
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          </footer>
        </form>
      </PaperSheet>
    </article>
  );
}
