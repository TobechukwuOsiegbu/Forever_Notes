import { createFileRoute, Link } from "@tanstack/react-router";

import { PovLedger } from "@/components/ledger/PovLedger";
import { NOTEBOOK_TITLE, excerpt, longDate, shortDate, type Letter } from "@/lib/letters";

const title = `My POV — ${NOTEBOOK_TITLE}`;
const description = "The letters you have written from your point of view, kept for your partner.";

export const Route = createFileRoute("/_authenticated/pov/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MyPov,
});

function MyPov() {
  return (
    <PovLedger side="mine">
      {({ letters, partnerName, tagline }) => (
        <div className="animate-paper min-w-0 space-y-12 sm:space-y-16">
          <PovLandingHeader
            letterCount={letters.length}
            partnerName={partnerName}
            tagline={tagline}
          />

          <WriteNewCard />

          {letters.length > 0 ? (
            <LetterList letters={letters} />
          ) : (
            <EmptyLedger />
          )}

          <GuidanceSection partnerName={partnerName} />
        </div>
      )}
    </PovLedger>
  );
}

function PovLandingHeader({
  letterCount,
  partnerName,
  tagline,
}: {
  letterCount: number;
  partnerName: string | null;
  tagline: string | null;
}) {
  const entryWord = letterCount === 1 ? "entry" : "entries";
  return (
    <header className="border-b border-ink/15 pb-8">
      <p className="mb-3 font-mono text-[10px] tracking-[0.2em] uppercase text-oxblood/70">
        My point of view
      </p>
      <h1 className="break-words font-display text-4xl italic leading-tight sm:text-5xl">
        {letterCount > 0 ? "Your side of the notebook" : "A blank page awaits"}
      </h1>
      {tagline ? (
        <p className="mt-3 break-words font-hand text-3xl leading-snug text-oxblood/80 sm:text-4xl">{tagline}</p>
      ) : (
        <p className="mt-3 text-sm text-ink/40">
          <Link to="/pairing" className="text-oxblood hover:underline">
            Add a cover tagline
          </Link>{" "}
          to sit under your notebook title.
        </p>
      )}
      <p className="mt-4 text-base leading-relaxed text-ink/70 sm:text-lg">
        {partnerName
          ? `You have filed ${letterCount} ${entryWord}. ${partnerName} can read every one of them.`
          : `You have filed ${letterCount} ${entryWord}. Pair with your significant other so they can read them too.`}
      </p>
    </header>
  );
}

function WriteNewCard() {
  return (
    <Link
      to="/pov/new"
      className="paper-grain group relative block overflow-hidden bg-sheet p-6 shadow-sheet ring-1 ring-ink/10 transition-transform hover:-translate-y-px sm:p-10"
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 sm:gap-6">
        <div className="min-w-0">
          <p className="mb-1 font-mono text-[10px] tracking-widest uppercase text-oxblood/70">
            Begin a new entry
          </p>
          <h2 className="break-words font-display text-2xl italic group-hover:text-oxblood sm:text-3xl">
            Write a letter from your POV
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/60">
            Set down your thoughts — it will be bound into the notebook and visible to your partner.
          </p>
        </div>
        <div className="flex size-12 shrink-0 items-center justify-center bg-oxblood text-3xl font-light text-primary-foreground transition-transform group-hover:scale-105 sm:size-14">
          +
        </div>
      </div>
    </Link>
  );
}

function LetterList({ letters }: { letters: Letter[] }) {
  return (
    <section>
      <h2 className="mb-8 font-mono text-[10px] tracking-[0.2em] uppercase text-ink/40">
        Filed entries
      </h2>
      <ol className="space-y-1">
        {letters.map((letter, index) => (
          <li key={letter.id}>
            <Link
              to="/pov/$id"
              params={{ id: letter.id }}
              className="group grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 gap-y-1 border-b border-ink/8 py-5 transition-colors hover:bg-ink/[0.02] sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-6 sm:py-6"
            >
              <span className="font-mono text-[10px] uppercase text-ink/40">
                {String(letters.length - index).padStart(2, "0")}
              </span>
              <div className="min-w-0">
                <div className="mb-1 font-mono text-[10px] uppercase text-ink/50">
                  {shortDate(letter.writtenAt)} · {longDate(letter.writtenAt).split(",")[0]}
                </div>
                <h3 className="break-words font-display text-xl italic group-hover:text-oxblood">
                  {letter.title}
                </h3>
                <p className="mt-1 line-clamp-1 text-sm text-ink/60">
                  {excerpt(letter.body)}
                </p>
              </div>
              <span className="hidden font-mono text-[10px] uppercase tracking-widest text-ink/30 transition-colors group-hover:text-oxblood sm:inline">
                Read →
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

function EmptyLedger() {
  return (
    <div className="border border-dashed border-ink/20 p-8 text-center sm:p-12">
      <p className="font-display text-2xl italic text-ink/50">Nothing filed yet</p>
      <p className="mt-2 text-sm text-ink/40">
        Your first letter will appear here once you write it.
      </p>
    </div>
  );
}

function GuidanceSection({ partnerName }: { partnerName: string | null }) {
  return (
    <section>
      <h2 className="mb-8 font-mono text-[10px] tracking-[0.2em] uppercase text-ink/40">
        How this notebook works
      </h2>
      <div className="grid grid-cols-1 gap-px bg-ink/10 sm:grid-cols-2">
        <div className="bg-sheet p-6 sm:p-8">
          <div className="mb-4 font-mono text-[10px] tracking-widest uppercase text-oxblood/70">
            Share your side
          </div>
          <h3 className="font-display text-2xl italic">Let them read your letters</h3>
          <p className="mt-3 text-sm leading-relaxed text-ink/60">
            {partnerName
              ? `You are paired with ${partnerName}. They can already read everything you file here.`
              : `Give your pairing code to your significant other. Once they enter it, your two notebooks are bound together and each of you sees the other's point of view.`}
          </p>
          <Link
            to="/pairing"
            className="mt-5 inline-block font-mono text-[10px] uppercase tracking-widest text-oxblood hover:underline"
          >
            {partnerName ? "View pairing details" : "Get your pairing code"} →
          </Link>
        </div>

        <div className="bg-sheet p-6 sm:p-8">
          <div className="mb-4 font-mono text-[10px] tracking-widest uppercase text-oxblood/70">
            Read their side
          </div>
          <h3 className="font-display text-2xl italic">Their point of view</h3>
          <p className="mt-3 text-sm leading-relaxed text-ink/60">
            {partnerName
              ? `Visit ${partnerName}'s page to read the letters they have written for you. You can read but not edit their entries.`
              : `When your partner starts writing, their letters will appear on the "Their POV" page — yours to read, never to change.`}
          </p>
          <Link
            to="/theirs"
            className="mt-5 inline-block font-mono text-[10px] uppercase tracking-widest text-oxblood hover:underline"
          >
            Go to their POV →
          </Link>
        </div>
      </div>
    </section>
  );
}
