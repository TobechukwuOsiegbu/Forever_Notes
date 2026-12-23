import { createPortal } from "react-dom";

export const SEND_MS = 3600;

export function SendLetterOverlay({ to }: { to: string | null }) {
  return createPortal(
    <div className="send-overlay" role="status">
      <div className="send-stage" aria-hidden="true">
        <div className="send-env">
          <div className="env-back" />
          <div className="env-letter" />
          <div className="env-front" />
          <div className="env-flap" />
          <div className="env-seal">♥</div>
        </div>
        <svg className="send-plane" viewBox="0 0 140 100">
          <path
            d="M2 98 C30 100 34 58 82 54"
            fill="none"
            stroke="var(--oxblood)"
            strokeWidth="1.5"
            strokeDasharray="4 7"
          />
          <g fill="var(--sheet)" stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round">
            <path d="M136 4 L68 30 L94 45 Z" />
            <path d="M136 4 L94 45 L112 72 Z" />
            <path d="M94 45 L95 66 L104 58 Z" />
          </g>
        </svg>
      </div>
      <p className="font-mono text-xs uppercase tracking-widest text-ink/60">
        {to ? `On its way to ${to}…` : "Filing your letter…"}
      </p>
    </div>,
    document.body,
  );
}
