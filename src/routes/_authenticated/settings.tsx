import { createFileRoute } from "@tanstack/react-router";
import { updatePassword, verifyBeforeUpdateEmail } from "firebase/auth";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { LedgerShell } from "@/components/ledger/LedgerShell";
import { PaperSheet } from "@/components/ledger/PaperSheet";
import { auth } from "@/integrations/firebase/client";
import { APP_NAME, NOTEBOOK_TITLE } from "@/lib/letters";
import { useNotebook, useUploadAvatar, useUpsertProfile } from "@/lib/use-notebook";

const title = `Profile settings — ${NOTEBOOK_TITLE}`;
const description =
  "Edit your email, password, profile picture and the character tags that describe you in the notebook.";

export const Route = createFileRoute("/_authenticated/settings")({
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
  component: Settings,
});

const TAG_SUGGESTIONS = [
  "Funny",
  "Romantic",
  "Jolly",
  "Gentle",
  "Dramatic",
  "Poetic",
  "Playful",
  "Steady",
  "Adventurous",
  "Sentimental",
  "Stubborn",
  "Softie",
];

function Settings() {
  const { data } = useNotebook();
  const saveProfile = useUpsertProfile();
  const uploadAvatar = useUploadAvatar();
  const fileInput = useRef<HTMLInputElement>(null);

  const myName = data?.profile?.display_name ?? "";
  const partnerName = data?.partner?.display_name ?? null;
  const tags = data?.profile?.character_tags ?? [];
  const avatarUrl = data?.avatarUrl ?? null;

  const [name, setName] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [customTag, setCustomTag] = useState("");
  const [busy, setBusy] = useState(false);

  async function saveTags(next: string[]) {
    const saved = await saveProfile
      .mutateAsync({ data: { characterTags: next } })
      .catch(() => null);
    if (!saved) toast.error("Could not save your tags");
  }

  function toggleTag(tag: string) {
    const has = tags.some((entry) => entry.toLowerCase() === tag.toLowerCase());
    void saveTags(
      has ? tags.filter((entry) => entry.toLowerCase() !== tag.toLowerCase()) : [...tags, tag],
    );
  }

  async function onPickFile(file: File) {
    if (file.size > 3_000_000) {
      toast.error("Please choose an image under 3MB");
      return;
    }
    const buffer = await file.arrayBuffer();
    let binary = "";
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]!);
    const result = await uploadAvatar
      .mutateAsync({
        data: {
          fileName: file.name,
          contentType: file.type || "image/jpeg",
          dataBase64: btoa(binary),
        },
      })
      .catch(() => null);
    if (!result) {
      toast.error("Could not upload that picture");
      return;
    }
    toast.success("Profile picture updated");
  }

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
            {APP_NAME} · Profile settings
          </p>
          <h1 className="font-display text-4xl italic">Who you are in this notebook</h1>
        </header>

        {/* Picture + signature */}
        <section className="mb-12 border-b border-ink/10 pb-10">
          <p className="mb-5 font-mono text-[10px] uppercase tracking-widest text-ink/50">
            Portrait &amp; signature
          </p>
          <div className="flex flex-wrap items-center gap-8">
            <div className="size-24 overflow-hidden rounded-full ring-1 ring-ink/20">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={`${myName || "Your"} profile picture`}
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex size-full items-center justify-center bg-ink/5 font-hand text-5xl text-ink/50">
                  {(myName || "?").charAt(0)}
                </div>
              )}
            </div>
            <div className="space-y-3">
              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void onPickFile(file);
                  event.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={uploadAvatar.isPending}
                className="px-5 py-2 text-xs font-medium tracking-widest uppercase text-oxblood ring-1 ring-oxblood transition-colors hover:bg-oxblood hover:text-primary-foreground disabled:opacity-40"
              >
                {uploadAvatar.isPending ? "Uploading…" : "Change picture"}
              </button>
              <p className="max-w-xs text-sm text-ink/60">
                A small portrait, kept private to the two of you. JPG or PNG, under 3MB.
              </p>
            </div>
          </div>

          <form
            className="mt-8 flex flex-wrap items-end gap-6"
            onSubmit={async (event) => {
              event.preventDefault();
              const next = (name ?? myName).trim();
              if (!next) return;
              const saved = await saveProfile
                .mutateAsync({ data: { displayName: next } })
                .catch(() => null);
              if (!saved) {
                toast.error("Could not save your name");
                return;
              }
              setName(null);
              toast.success("Signature updated");
            }}
          >
            <label className="block">
              <span className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-ink/50">
                How you sign your letters
              </span>
              <input
                value={name ?? myName}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your name"
                className="w-64 border-b border-ink/20 bg-transparent pb-1 font-hand text-4xl text-ink/80 placeholder:text-ink/30 focus:border-oxblood focus:outline-none"
              />
            </label>
            <button
              type="submit"
              disabled={saveProfile.isPending}
              className="px-5 py-2 text-xs font-medium tracking-widest uppercase text-oxblood ring-1 ring-oxblood transition-colors hover:bg-oxblood hover:text-primary-foreground disabled:opacity-40"
            >
              Save
            </button>
          </form>
        </section>

        {/* Character tags */}
        <section className="mb-12 border-b border-ink/10 pb-10">
          <p className="mb-2 font-mono text-[10px] uppercase tracking-widest text-ink/50">
            Relationship character tags
          </p>
          <p className="mb-5 text-sm text-ink/60">
            Pick the words that describe you in this love story. Tap to add or remove.
          </p>
          <div className="flex flex-wrap gap-2">
            {Array.from(new Set([...TAG_SUGGESTIONS, ...tags])).map((tag) => {
              const active = tags.some((entry) => entry.toLowerCase() === tag.toLowerCase());
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`px-3 py-1.5 font-mono text-[10px] tracking-widest uppercase transition-colors ${
                    active
                      ? "bg-oxblood text-primary-foreground"
                      : "text-ink/60 ring-1 ring-ink/20 hover:text-oxblood hover:ring-oxblood"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
          <form
            className="mt-6 flex flex-wrap items-end gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              const tag = customTag.trim();
              if (!tag) return;
              void saveTags([...tags, tag]);
              setCustomTag("");
            }}
          >
            <label className="block">
              <span className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-ink/50">
                Add your own
              </span>
              <input
                value={customTag}
                onChange={(event) => setCustomTag(event.target.value)}
                maxLength={40}
                placeholder="e.g. hopeless flirt"
                className="w-56 border-b border-ink/20 bg-transparent pb-1 text-lg placeholder:text-ink/30 focus:border-oxblood focus:outline-none"
              />
            </label>
            <button
              type="submit"
              disabled={customTag.trim().length === 0}
              className="px-4 py-2 text-xs font-medium tracking-widest uppercase text-oxblood ring-1 ring-oxblood transition-colors hover:bg-oxblood hover:text-primary-foreground disabled:opacity-40"
            >
              Add tag
            </button>
          </form>
        </section>

        {/* Email */}
        <section className="mb-12 border-b border-ink/10 pb-10">
          <p className="mb-5 font-mono text-[10px] uppercase tracking-widest text-ink/50">
            Sign-in email
          </p>
          <form
            className="flex flex-wrap items-end gap-6"
            onSubmit={async (event) => {
              event.preventDefault();
              if (!auth.currentUser) {
                toast.error("Please sign in again first");
                return;
              }
              setBusy(true);
              try {
                await verifyBeforeUpdateEmail(auth.currentUser, email.trim());
                setEmail("");
                toast.success("Check your inbox to confirm the new email");
              } catch (err) {
                const msg =
                  err instanceof Error && err.message.includes("requires-recent-login")
                    ? "Please sign out and sign back in before changing your email."
                    : err instanceof Error
                      ? err.message
                      : "Could not update email";
                toast.error(msg);
              } finally {
                setBusy(false);
              }
            }}
          >
            <label className="block">
              <span className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-ink/50">
                New email address
              </span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="w-72 border-b border-ink/20 bg-transparent pb-1 text-lg placeholder:text-ink/30 focus:border-oxblood focus:outline-none"
              />
            </label>
            <button
              type="submit"
              disabled={busy || email.trim().length === 0}
              className="px-5 py-2 text-xs font-medium tracking-widest uppercase text-oxblood ring-1 ring-oxblood transition-colors hover:bg-oxblood hover:text-primary-foreground disabled:opacity-40"
            >
              Update email
            </button>
          </form>
        </section>

        {/* Password */}
        <section>
          <p className="mb-5 font-mono text-[10px] uppercase tracking-widest text-ink/50">
            Password
          </p>
          <form
            className="flex flex-wrap items-end gap-6"
            onSubmit={async (event) => {
              event.preventDefault();
              if (password.length < 8) {
                toast.error("Use at least 8 characters");
                return;
              }
              if (password !== confirm) {
                toast.error("Passwords do not match");
                return;
              }
              if (!auth.currentUser) {
                toast.error("Please sign in again first");
                return;
              }
              setBusy(true);
              try {
                await updatePassword(auth.currentUser, password);
                setPassword("");
                setConfirm("");
                toast.success("Password updated");
              } catch (err) {
                const msg =
                  err instanceof Error && err.message.includes("requires-recent-login")
                    ? "Please sign out and sign back in before changing your password."
                    : err instanceof Error
                      ? err.message
                      : "Could not update password";
                toast.error(msg);
              } finally {
                setBusy(false);
              }
            }}
          >
            <label className="block">
              <span className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-ink/50">
                New password
              </span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-56 border-b border-ink/20 bg-transparent pb-1 text-lg focus:border-oxblood focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-ink/50">
                Confirm
              </span>
              <input
                type="password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                className="w-56 border-b border-ink/20 bg-transparent pb-1 text-lg focus:border-oxblood focus:outline-none"
              />
            </label>
            <button
              type="submit"
              disabled={busy || password.length === 0}
              className="px-5 py-2 text-xs font-medium tracking-widest uppercase text-oxblood ring-1 ring-oxblood transition-colors hover:bg-oxblood hover:text-primary-foreground disabled:opacity-40"
            >
              Update password
            </button>
          </form>
        </section>
      </PaperSheet>
    </LedgerShell>
  );
}
