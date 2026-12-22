import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { LedgerShell } from "@/components/ledger/LedgerShell";
import { LetterEditor } from "@/components/ledger/LetterEditor";
import { NOTEBOOK_TITLE } from "@/lib/letters";
import { useCreateLetter, useNotebook } from "@/lib/use-notebook";

const title = `A new letter — ${NOTEBOOK_TITLE}`;
const description = "Set down a new letter from your point of view.";

export const Route = createFileRoute("/_authenticated/pov/new")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: NewLetter,
});

function NewLetter() {
  const navigate = useNavigate();
  const { data } = useNotebook();
  const create = useCreateLetter();
  const myName = data?.profile?.display_name ?? "";
  const partnerName = data?.partner?.display_name ?? null;

  return (
    <LedgerShell
      letters={data?.mine ?? []}
      basePath="/pov"
      volume={partnerName ? `${myName} & ${partnerName}` : `${myName} — unpaired`}
      notebookTitle={data?.profile?.notebook_title ?? undefined}
      indexLabel="My entries"
      emptyIndex="Nothing filed yet."
    >
      <LetterEditor
        heading="A new entry — from my POV"
        saveLabel={create.isPending ? "Filing…" : "File this letter"}
        initial={{ title: "", place: "", body: "", signature: myName, note: "" }}
        onSave={(draft) => {
          create.mutate(
            { data: draft },
            {
              onSuccess: (result) => navigate({ to: "/pov/$id", params: { id: result.id } }),
              onError: () => toast.error("The letter could not be filed"),
            },
          );
        }}
        onDiscard={() => navigate({ to: "/pov" })}
      />
    </LedgerShell>
  );
}
