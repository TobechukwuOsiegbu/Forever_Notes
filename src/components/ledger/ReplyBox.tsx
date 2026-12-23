import { useEffect, useState, type FormEvent } from "react";
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { toast } from "sonner";

import { db } from "@/integrations/firebase/client";
import { timestampToIso } from "@/lib/firebase-notebook";
import { useNotebook } from "@/lib/use-notebook";

type Reply = { id: string; authorId: string; authorName: string; body: string; createdAt: unknown };

export function ReplyBox({ letterId }: { letterId: string }) {
  const { data } = useNotebook();
  const [replies, setReplies] = useState<Reply[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(
    () =>
      onSnapshot(
        query(
          collection(db, "letters", letterId, "replies"),
          orderBy("createdAt", "desc"),
          limit(100),
        ),
        (snap) => setReplies(snap.docs.map((d) => d.data() as Reply).reverse()),
        () => setFailed(true),
      ),
    [letterId],
  );

  const me = data?.profile;
  if (!me || (!data.partner && replies.length === 0)) return null;

  async function send(event: FormEvent) {
    event.preventDefault();
    const body = text.trim();
    if (!body || !me) return;
    setBusy(true);
    const id = crypto.randomUUID();
    try {
      await setDoc(doc(db, "letters", letterId, "replies", id), {
        id,
        authorId: me.id,
        authorName: me.display_name,
        body,
        createdAt: serverTimestamp(),
      });
      setText("");
    } catch {
      toast.error("Your reply could not be sent");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-10 border-t border-ink/15 pt-5">
      <h3 className="font-mono text-[10px] uppercase tracking-widest text-ink/50">Replies</h3>
      {failed && <p className="mt-2 text-sm text-oxblood">Replies could not be loaded.</p>}
      <ul className="mt-3 space-y-3">
        {replies.map((r) => (
          <li key={r.id}>
            <p className="whitespace-pre-wrap break-words font-display text-lg italic">{r.body}</p>
            <p className="font-mono text-[10px] uppercase text-ink/40">
              {r.authorName} ·{" "}
              {new Date(timestampToIso(r.createdAt)).toLocaleDateString(undefined, {
                day: "numeric",
                month: "short",
              })}
            </p>
          </li>
        ))}
      </ul>
      <form onSubmit={send} className="mt-4 flex items-end gap-3">
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={2}
          maxLength={500}
          aria-label="Your reply"
          placeholder="Write a little reply…"
          className="min-w-0 flex-1 resize-y border border-ink/20 bg-transparent p-3 focus:border-oxblood focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy || !text.trim()}
          className="bg-oxblood px-4 py-3 text-xs uppercase tracking-widest text-primary-foreground disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </section>
  );
}
