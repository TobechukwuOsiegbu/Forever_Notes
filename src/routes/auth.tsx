import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "firebase/auth";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { auth, googleProvider, waitForAuthReady } from "@/integrations/firebase/client";
import { ensureUserProfile } from "@/lib/firebase-notebook";
import { NOTEBOOK_TITLE } from "@/lib/letters";
import { usePairWithCode, useUpsertProfile } from "@/lib/use-notebook";

const title = `Sign in — ${NOTEBOOK_TITLE}`;
const PENDING_KEY = "notebook-pending-setup";

const description =
  "Create your account, pair with your significant other, and start keeping letters from your point of view.";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { mode?: "signup" } =>
    search["mode"] === "signup" ? { mode: "signup" } : {},
  component: AuthPage,
});

function formatAuthError(error: unknown): string {
  const code =
    error != null && typeof error === "object" && "code" in error
      ? String((error as { code?: unknown }).code ?? "")
      : "";
  if (code === "auth/operation-not-allowed") {
    return "Email/password sign-in is disabled in Firebase Authentication. Enable it in the Firebase Console or continue with Google.";
  }
  if (code === "auth/popup-closed-by-user") {
    return "Google sign-in popup was closed before finishing.";
  }
  if (code === "auth/invalid-credential" || code === "auth/wrong-password") {
    return "Incorrect email or password.";
  }
  if (code === "auth/email-already-in-use") {
    return "An account with this email already exists.";
  }
  return error instanceof Error ? error.message : "Something went wrong";
}

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [isSignup, setIsSignup] = useState(search.mode === "signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const checkedSessionRef = useRef(false);

  const { mutateAsync: saveProfileAsync } = useUpsertProfile();
  const { mutateAsync: pairAsync } = usePairWithCode();

  const applyPending = useCallback(async () => {
    await ensureUserProfile();
    const raw = window.localStorage.getItem(PENDING_KEY);
    if (!raw) return;
    window.localStorage.removeItem(PENDING_KEY);
    try {
      const pending = JSON.parse(raw) as { name?: string; code?: string };
      if (pending.name) {
        await saveProfileAsync({ data: { displayName: pending.name } });
      }
      if (pending.code) {
        const result = await pairAsync({ data: { code: pending.code } });
        if (!result.ok) toast.error(result.error ?? "Pairing failed");
        else toast.success(`Paired with ${result.partner_name}`);
      }
    } catch {
      toast.error("Could not finish setting up your notebook");
    }
  }, [pairAsync, saveProfileAsync]);

  useEffect(() => {
    if (checkedSessionRef.current) return;
    checkedSessionRef.current = true;
    void waitForAuthReady().then((user) => {
      if (!user) return;
      if (!user.emailVerified) {
        setNotice(
          "Check your inbox for a verification link, then sign in again — your name and pairing code are remembered.",
        );
        return;
      }
      void applyPending().then(() => navigate({ to: "/pov", replace: true }));
    });
  }, [applyPending, navigate]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      if (isSignup) {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const displayName = name.trim() || "Anonymous";
        await updateProfile(cred.user, { displayName });
        window.localStorage.setItem(
          PENDING_KEY,
          JSON.stringify({ name: displayName, code: code.trim() }),
        );
        if (!cred.user.emailVerified) {
          await sendEmailVerification(cred.user);
          await signOut(auth);
          setIsSignup(false);
          setNotice(
            "Check your email to verify your account, then sign in here — your name and pairing code are remembered.",
          );
          return;
        }
        await applyPending();
        navigate({ to: "/pairing", replace: true });
      } else {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        await cred.user.reload();
        if (!cred.user.emailVerified) {
          await sendEmailVerification(cred.user).catch(() => {});
          await signOut(auth);
          setNotice(
            "Your email is not verified yet. We sent a fresh verification link — verify it and sign in again.",
          );
          return;
        }
        await applyPending();
        navigate({ to: "/pov", replace: true });
      }
    } catch (error) {
      const msg = formatAuthError(error);
      setNotice(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }

  async function onGoogle() {
    setBusy(true);
    setNotice(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!cred.user.emailVerified) {
        toast.error("Your Google account must have a verified email address.");
        setBusy(false);
        return;
      }
      await applyPending();
      navigate({ to: "/pov", replace: true });
    } catch (error) {
      const msg = formatAuthError(error);
      toast.error(msg);
      setBusy(false);
    }
  }

  return (
    <div className="relative min-h-screen bg-paper px-6 py-20 text-ink sm:px-12">
      <div className="fixed inset-0 -z-10 drawer-grain pointer-events-none opacity-[0.04]" />
      <div className="animate-paper mx-auto max-w-md">
        <Link
          to="/"
          className="font-mono text-[10px] uppercase tracking-[0.3em] text-ink/50 hover:text-oxblood"
        >
          ← {NOTEBOOK_TITLE}
        </Link>
        <h1 className="mt-8 font-display text-4xl italic">
          {isSignup ? "Begin your side of the notebook" : "Return to your notebook"}
        </h1>

        <form onSubmit={onSubmit} className="mt-10 space-y-6">
          {isSignup && (
            <Field label="Your name (as you sign your letters)">
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                className="w-full border-b border-ink/20 bg-transparent pb-2 text-lg focus:border-oxblood focus:outline-none"
              />
            </Field>
          )}
          <Field label="Email">
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              className="w-full border-b border-ink/20 bg-transparent pb-2 text-lg focus:border-oxblood focus:outline-none"
            />
          </Field>
          <Field label="Password">
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={6}
              className="w-full border-b border-ink/20 bg-transparent pb-2 text-lg focus:border-oxblood focus:outline-none"
            />
          </Field>

          {isSignup && (
            <div className="border border-dashed border-oxblood/40 p-5">
              <Field label="Pairing — your significant other's code">
                <input
                  value={code}
                  onChange={(event) => setCode(event.target.value.toUpperCase())}
                  placeholder="e.g. 7QK2LM"
                  className="w-full border-b border-ink/20 bg-transparent pb-2 font-mono text-lg tracking-[0.3em] uppercase placeholder:text-ink/30 focus:border-oxblood focus:outline-none"
                />
              </Field>
              <p className="mt-3 text-sm leading-relaxed text-ink/60">
                Leave this blank if you are first — you&apos;ll get your own code to share, and they
                can pair with it when they sign up.
              </p>
            </div>
          )}

          {notice && <p className="font-mono text-xs uppercase text-oxblood">{notice}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full bg-oxblood px-6 py-3 text-xs font-medium tracking-widest uppercase text-primary-foreground transition-transform hover:-translate-y-px disabled:opacity-50"
          >
            {isSignup ? "Create account" : "Sign in"}
          </button>
        </form>

        <button
          type="button"
          onClick={onGoogle}
          disabled={busy}
          className="mt-4 w-full px-6 py-3 text-xs font-medium tracking-widest uppercase text-oxblood ring-1 ring-oxblood transition-colors hover:bg-oxblood hover:text-primary-foreground disabled:opacity-50"
        >
          Continue with Google
        </button>

        <button
          type="button"
          onClick={() => setIsSignup((value) => !value)}
          className="mt-8 font-mono text-[11px] uppercase tracking-widest text-ink/60 underline hover:text-oxblood"
        >
          {isSignup ? "I already have an account" : "I need an account"}
        </button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block font-mono text-[10px] uppercase tracking-widest text-ink/50">
        {label}
      </span>
      {children}
    </label>
  );
}
