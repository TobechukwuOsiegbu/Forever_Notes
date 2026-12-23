import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { PaperSheet } from "@/components/ledger/PaperSheet";
import { LedgerShell } from "@/components/ledger/LedgerShell";
import { APP_NAME, DEFAULT_NOTEBOOK_TITLE, NOTEBOOK_TITLE } from "@/lib/letters";
import { useNotebook, usePairWithCode, useUpsertProfile } from "@/lib/use-notebook";

const title = `Pairing — ${NOTEBOOK_TITLE}`;
const description =
  "Share your pairing code, or enter your significant other's to bind the two notebooks.";

export const Route = createFileRoute("/_authenticated/pairing")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: Pairing,
});

function Pairing() {
  const { data } = useNotebook();
  const pair = usePairWithCode();
  const saveProfile = useUpsertProfile();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [notebook, setNotebook] = useState<string | null>(null);
  const [tagline, setTagline] = useState<string | null>(null);

  const myName = data?.profile?.display_name ?? "";
  const partnerName = data?.partner?.display_name ?? null;
  const notebookTitle = data?.profile?.notebook_title ?? DEFAULT_NOTEBOOK_TITLE;
  const notebookTagline = data?.profile?.notebook_tagline ?? "";

  return (
    <LedgerShell
      letters={data?.mine ?? []}
      basePath="/pov"
      volume={partnerName ? `${myName} & ${partnerName}` : `${myName} — unpaired`}
      notebookTitle={data?.profile?.notebook_title ?? undefined}
      indexLabel="My entries"
      emptyIndex="Nothing filed yet."
    >
      <PaperSheet>
        <header className="mb-10 border-b border-ink/10 pb-8">
          <p className="mb-2 font-mono text-[11px] tracking-widest uppercase text-ink/50">
            {APP_NAME} · Pairing &amp; settings
          </p>
          <h1 className="font-display text-4xl italic">Two points of view, one notebook</h1>
        </header>

        <section className="mb-12 border-b border-ink/10 pb-10">
          <p className="mb-4 font-mono text-[10px] uppercase tracking-widest text-ink/50">
            Your notebook title
          </p>
          <form
            className="space-y-5"
            onSubmit={async (event) => {
              event.preventDefault();
              const next = (notebook ?? notebookTitle).trim();
              if (!next) return;
              const saved = await saveProfile
                .mutateAsync({
                  data: {
                    notebookTitle: next,
                    notebookTagline: (tagline ?? notebookTagline).trim(),
                  },
                })
                .catch(() => null);
              if (!saved) {
                toast.error("Could not save your notebook cover");
                return;
              }
              setNotebook(null);
              setTagline(null);
              toast.success("Notebook cover saved");
            }}
          >
            <input
              value={notebook ?? notebookTitle}
              onChange={(event) => setNotebook(event.target.value)}
              placeholder="e.g. La Joie De Ma Lumière Brillante"
              maxLength={120}
              className="w-full border-b border-ink/20 bg-transparent pb-2 font-display text-3xl italic placeholder:text-ink/25 focus:border-oxblood focus:outline-none"
            />
            <p className="text-sm text-ink/60">
              This is the name shown at the top of your pages. Your significant other keeps their
              own title for their side of the notebook.
            </p>
            <div>
              <span className="mb-2 block font-mono text-[10px] uppercase tracking-widest text-ink/50">
                Cover tagline (optional)
              </span>
              <input
                value={tagline ?? notebookTagline}
                onChange={(event) => setTagline(event.target.value)}
                placeholder="e.g. every day, a little more"
                maxLength={140}
                className="w-full border-b border-ink/20 bg-transparent pb-2 font-hand text-3xl text-ink/80 placeholder:text-ink/25 focus:border-oxblood focus:outline-none"
              />
              <p className="mt-2 text-sm text-ink/60">
                A short line shown beneath your notebook title on your POV page. Leave it empty to
                hide it.
              </p>
            </div>
            <button
              type="submit"
              disabled={saveProfile.isPending || (notebook ?? notebookTitle).trim().length === 0}
              className="px-5 py-2 text-xs font-medium tracking-widest uppercase text-oxblood ring-1 ring-oxblood transition-colors hover:bg-oxblood hover:text-primary-foreground disabled:opacity-40"
            >
              {saveProfile.isPending ? "Saving…" : "Save title & tagline"}
            </button>
          </form>
        </section>

        <section className="space-y-4">
          <p className="font-mono text-[10px] uppercase tracking-widest text-ink/50">
            Your pairing code
          </p>
          <p className="font-mono text-4xl tracking-[0.4em] text-oxblood">
            {data?.profile?.pair_code ?? "······"}
          </p>
          <p className="text-lg text-ink/70">
            Give this to your significant other. When they enter it, your notebooks are bound
            together and each of you sees the other&apos;s point of view.
          </p>
        </section>

        <section className="mt-12 border-t border-ink/10 pt-10">
          {partnerName ? (
            <p className="text-xl leading-relaxed">
              You are paired with <span className="font-display italic">{partnerName}</span>.{" "}
              <Link to="/theirs" className="text-oxblood underline">
                Read their POV
              </Link>
              .
            </p>
          ) : (
            <form
              className="space-y-6"
              onSubmit={async (event) => {
                event.preventDefault();
                const result = await pair.mutateAsync({ data: { code } }).catch(() => null);
                if (!result) {
                  toast.error("Pairing failed");
                  return;
                }
                if (!result.ok) {
                  toast.error(result.error ?? "Pairing failed");
                  return;
                }
                toast.success(`Paired with ${result.partner_name}`);
                setCode("");
              }}
            >
              <label className="block">
                <span className="mb-2 block font-mono text-[10px] uppercase tracking-widest text-ink/50">
                  Their pairing code
                </span>
                <input
                  value={code}
                  onChange={(event) => setCode(event.target.value.toUpperCase())}
                  placeholder="e.g. 7QK2LM"
                  className="w-full border-b border-ink/20 bg-transparent pb-2 font-mono text-2xl tracking-[0.3em] uppercase placeholder:text-ink/25 focus:border-oxblood focus:outline-none"
                />
              </label>
              <button
                type="submit"
                disabled={pair.isPending || code.trim().length === 0}
                className="bg-oxblood px-6 py-2 text-xs font-medium tracking-widest uppercase text-primary-foreground transition-transform hover:-translate-y-px disabled:opacity-50"
              >
                {pair.isPending ? "Pairing…" : "Pair our notebooks"}
              </button>
            </form>
          )}
        </section>

        <section className="mt-12 border-t border-ink/10 pt-10">
          <form
            className="flex flex-wrap items-end gap-6"
            onSubmit={async (event) => {
              event.preventDefault();
              await saveProfile.mutateAsync({ data: { displayName: name } }).catch(() => {
                toast.error("Could not save your name");
              });
              setName("");
              toast.success("Signature updated");
            }}
          >
            <label className="block">
              <span className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-ink/50">
                Change how you sign ({myName || "unset"})
              </span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your name"
                className="w-64 border-b border-ink/20 bg-transparent pb-1 font-hand text-4xl text-ink/80 placeholder:text-ink/30 focus:border-oxblood focus:outline-none"
              />
            </label>
            <button
              type="submit"
              disabled={saveProfile.isPending || name.trim().length === 0}
              className="px-5 py-2 text-xs font-medium tracking-widest uppercase text-oxblood ring-1 ring-oxblood transition-colors hover:bg-oxblood hover:text-primary-foreground disabled:opacity-40"
            >
              Save
            </button>
          </form>
        </section>
      </PaperSheet>
    </LedgerShell>
  );
}
