import { createFileRoute, Link } from "@tanstack/react-router";

import { NOTEBOOK_TITLE } from "@/lib/letters";

const title = `${NOTEBOOK_TITLE} — a POV letter notebook for two`;
const description =
  "Two paired accounts, two points of view. Write letters from your side of the story and they appear on your significant other's page.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="relative min-h-screen bg-paper px-6 py-24 text-ink sm:px-12">
      <div className="fixed inset-0 -z-10 drawer-grain pointer-events-none opacity-[0.04]" />
      <div className="animate-paper mx-auto max-w-2xl">
        <p className="font-mono text-[10px] tracking-[0.3em] uppercase text-oxblood/70">
          A notebook kept by two
        </p>
        <h1 className="mt-6 text-balance font-script text-[2.75rem] font-normal not-italic leading-[1.15] tracking-[0.01em] sm:text-[3.5rem] md:text-[3.75rem]">
          {NOTEBOOK_TITLE}
        </h1>
        <p className="mt-8 text-xl leading-relaxed text-ink/80">
          Each of you keeps your own point of view. Everything you set down on your side is bound
          into your significant other&apos;s notebook — revisions, margin notes and all.
        </p>
        <ol className="mt-12 space-y-4 font-mono text-xs uppercase tracking-widest text-ink/60">
          <li>I. Make an account and name your notebook</li>
          <li>II. Pair with your partner&apos;s code</li>
          <li>III. Write from your POV, read theirs</li>
        </ol>
        <div className="mt-14 flex flex-wrap items-center gap-6">
          <Link
            to="/auth"
            className="bg-oxblood px-6 py-3 text-xs font-medium tracking-widest uppercase text-primary-foreground transition-transform hover:-translate-y-px"
          >
            Open the notebook
          </Link>
          <Link
            to="/auth"
            search={{ mode: "signup" }}
            className="font-mono text-[11px] uppercase tracking-widest text-ink/60 underline hover:text-oxblood"
          >
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}
