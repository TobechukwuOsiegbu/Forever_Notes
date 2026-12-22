import { Component, type ErrorInfo, type ReactNode } from "react";

import type { FirestoreErrorInfo } from "@/integrations/firebase/client";

type Props = {
  children: ReactNode;
};

type State = {
  error: Error | null;
};

function parseFirestoreError(message: string): FirestoreErrorInfo | null {
  try {
    const parsed = JSON.parse(message) as Partial<FirestoreErrorInfo>;
    if (parsed && typeof parsed.error === "string" && typeof parsed.operationType === "string") {
      return parsed as FirestoreErrorInfo;
    }
    return null;
  } catch {
    return null;
  }
}

export class FirebaseErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("FirebaseErrorBoundary caught:", error, info.componentStack);
  }

  override render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const fsInfo = parseFirestoreError(error.message);
    const displayMessage = fsInfo
      ? fsInfo.error.includes("permission") || fsInfo.error.includes("insufficient")
        ? "You do not have permission to view or change this folio entry."
        : fsInfo.error
      : error.message || "Something unexpected interrupted your notebook session.";

    return (
      <div className="flex min-h-screen items-center justify-center bg-paper px-6 py-16 text-ink">
        <div className="w-full max-w-lg border border-ink/15 bg-sheet p-8 shadow-sheet sm:p-10">
          <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-oxblood/80">
            Archival Interruption
          </p>
          <h1 className="mt-3 font-display text-3xl italic">The ledger could not open this page</h1>
          <p className="mt-3 text-base leading-relaxed text-ink/75">{displayMessage}</p>
          {fsInfo && (
            <p className="mt-3 font-mono text-[11px] text-ink/50">
              {fsInfo.operationType.toUpperCase()} · {fsInfo.path ?? "firestore"}
            </p>
          )}
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                this.setState({ error: null });
                window.location.reload();
              }}
              className="bg-oxblood px-5 py-2.5 font-mono text-xs uppercase tracking-widest text-primary-foreground transition-transform hover:-translate-y-px"
            >
              Reload notebook
            </button>
            <a
              href="/pov"
              className="border border-ink/20 px-5 py-2.5 font-mono text-xs uppercase tracking-widest text-ink/75 transition-colors hover:border-oxblood hover:text-oxblood"
            >
              Return to My POV
            </a>
          </div>
        </div>
      </div>
    );
  }
}
