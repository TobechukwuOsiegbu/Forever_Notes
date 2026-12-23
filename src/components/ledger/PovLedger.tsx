import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { LedgerShell } from "./LedgerShell";
import type { Letter } from "@/lib/letters";
import { useNotebook } from "@/lib/use-notebook";

export function PovLedger({
  side,
  activeId,
  children,
}: {
  side: "mine" | "theirs";
  activeId?: string;
  children: (state: {
    letters: Letter[];
    partnerName: string | null;
    notebookTitle: string | null;
    tagline: string | null;
  }) => ReactNode;
}) {
  const { data, isPending, error } = useNotebook();

  const letters = (side === "mine" ? data?.mine : data?.theirs) ?? [];
  const myName = data?.profile?.display_name ?? "You";
  const partnerName = data?.partner?.display_name ?? null;
  const notebookTitle =
    side === "mine" ? data?.profile?.notebook_title : data?.partner?.notebook_title;
  const volume = partnerName ? `${myName} & ${partnerName}` : `${myName} — unpaired`;

  const body = (() => {
    if (isPending) {
      return (
        <p className="animate-paper font-mono text-xs uppercase text-ink/50">
          Opening the notebook…
        </p>
      );
    }
    if (error) {
      return (
        <p className="animate-paper font-display text-2xl italic text-oxblood">
          The notebook could not be opened. Try refreshing.
        </p>
      );
    }
    if (side === "theirs" && !partnerName) {
      return (
        <div className="animate-paper">
          <h1 className="font-display text-4xl italic">No significant other yet</h1>
          <p className="mt-4 text-lg text-ink/70">
            <Link to="/pairing" className="text-oxblood underline">
              Share your pairing code
            </Link>{" "}
            and their point of view will appear here.
          </p>
        </div>
      );
    }
    return children({
      letters,
      partnerName,
      notebookTitle: notebookTitle ?? null,
      tagline:
        (side === "mine" ? data?.profile?.notebook_tagline : data?.partner?.notebook_tagline) ??
        null,
    });
  })();

  return (
    <LedgerShell
      letters={letters}
      activeId={activeId}
      basePath={side === "mine" ? "/pov" : "/theirs"}
      volume={volume}
      indexLabel={side === "mine" ? "My entries" : `${partnerName ?? "Their"} entries`}
      notebookTitle={notebookTitle ?? undefined}
      emptyIndex={side === "mine" ? "Nothing filed yet." : "They have not written anything yet."}
    >
      {body}
    </LedgerShell>
  );
}
