import { createFileRoute, Link } from "@tanstack/react-router";

import { PovLedger } from "@/components/ledger/PovLedger";
import { LetterView } from "@/components/ledger/LetterView";
import { NOTEBOOK_TITLE } from "@/lib/letters";

const title = `A letter from my POV — ${NOTEBOOK_TITLE}`;
const description = "One entry from your side of the notebook, with its full revision history.";

export const Route = createFileRoute("/_authenticated/pov/$id/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: MyLetter,
});

function MyLetter() {
  const { id } = Route.useParams();
  return (
    <PovLedger side="mine" activeId={id}>
      {({ letters }) => {
        const letter = letters.find((entry) => entry.id === id);
        if (!letter) {
          return (
            <div className="animate-paper">
              <h1 className="font-display text-3xl italic">This page has been torn out</h1>
              <p className="mt-4 text-lg text-ink/70">
                <Link to="/pov" className="text-oxblood underline">
                  Return to your POV
                </Link>
              </p>
            </div>
          );
        }
        return <LetterView key={letter.id} letter={letter} />;
      }}
    </PovLedger>
  );
}
