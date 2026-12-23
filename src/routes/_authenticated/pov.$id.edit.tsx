import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { LedgerShell } from "@/components/ledger/LedgerShell";
import { LetterEditor } from "@/components/ledger/LetterEditor";
import { NOTEBOOK_TITLE } from "@/lib/letters";
import { useDeleteLetter, useNotebook, useUpdateLetter } from "@/lib/use-notebook";

const title = `Revise a letter — ${NOTEBOOK_TITLE}`;
const description = "Revise one of your letters; every save is filed as a new revision.";

export const Route = createFileRoute("/_authenticated/pov/$id/edit")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: EditLetter,
});

function EditLetter() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { data, isPending } = useNotebook();
  const update = useUpdateLetter();
  const remove = useDeleteLetter();
  const letter = data?.mine.find((entry) => entry.id === id);
  const myName = data?.profile?.display_name ?? "";
  const partnerName = data?.partner?.display_name ?? null;

  return (
    <LedgerShell
      letters={data?.mine ?? []}
      activeId={id}
      basePath="/pov"
      volume={partnerName ? `${myName} & ${partnerName}` : `${myName} — unpaired`}
      notebookTitle={data?.profile?.notebook_title ?? undefined}
      indexLabel="My entries"
      emptyIndex="Nothing filed yet."
    >
      {isPending ? (
        <p className="animate-paper font-mono text-xs uppercase text-ink/50">
          Opening the notebook…
        </p>
      ) : letter ? (
        <LetterEditor
          key={letter.id}
          heading={`Revising entry no. ${letter.entryNo}`}
          saveLabel={update.isPending ? "Saving…" : "Save revision"}
          initial={{
            title: letter.title,
            place: letter.place,
            body: letter.body,
            signature: letter.signature || myName,
            note: "",
          }}
          onSave={(draft) => {
            update.mutate(
              { data: { ...draft, id } },
              {
                onSuccess: () => navigate({ to: "/pov/$id", params: { id } }),
                onError: () => toast.error("The revision could not be saved"),
              },
            );
          }}
          onDiscard={() => navigate({ to: "/pov/$id", params: { id } })}
          isDeleting={remove.isPending}
          onDelete={() => {
            remove.mutate(
              { data: { id } },
              {
                onSuccess: () => {
                  toast.success("Letter deleted");
                  void navigate({ to: "/pov" });
                },
                onError: () => toast.error("The letter could not be deleted"),
              },
            );
          }}
        />
      ) : (
        <p className="animate-paper font-display text-2xl italic">That entry is not in your POV.</p>
      )}
    </LedgerShell>
  );
}
