import type { ReactNode } from "react";

export function PaperSheet({ children }: { children: ReactNode }) {
  return (
    <div className="paper-grain relative overflow-hidden bg-sheet p-6 shadow-sheet ring-1 ring-ink/10 sm:p-12 lg:p-20">
      {children}
    </div>
  );
}
