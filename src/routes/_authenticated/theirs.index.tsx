import { createFileRoute } from "@tanstack/react-router";

import { PovLedger } from "@/components/ledger/PovLedger";
import { LetterView } from "@/components/ledger/LetterView";
import { NOTEBOOK_TITLE } from "@/lib/letters";

const title = `Their POV — ${NOTEBOOK_TITLE}`;
const description = "The letters your significant other has written from their point of view.";

export const Route = createFileRoute("/_authenticated/theirs/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: TheirPov,
});

function TheirPov() {
  return (
    <PovLedger side="theirs">
      {({ letters, partnerName }) => {
        const latest = letters[0];
        if (!latest) {
          return (
            <div className="animate-paper">
              <h1 className="font-display text-4xl italic">
                {partnerName} has not written yet
              </h1>
              <p className="mt-4 text-lg text-ink/70">
                Their letters will be bound here as soon as they file one.
              </p>
            </div>
          );
        }
        return <LetterView letter={latest} readOnly />;
      }}
    </PovLedger>
  );
}
