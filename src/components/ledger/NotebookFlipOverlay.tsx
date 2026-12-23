import { useEffect, useState } from "react";

import { subscribePageFlip, type FlipState } from "@/lib/page-flip";

// Nested strips let the page bend as it turns.
function Strip({ i }: { i: number }) {
  return (
    <div className="curl-strip" style={{ "--i": i } as React.CSSProperties}>
      <div className="curl-face" />
      <div className="curl-face curl-back" />
      {i < 7 && <Strip i={i + 1} />}
    </div>
  );
}

/**
 * Full-viewport 3D open-notebook page-turn overlay triggered by navigation
 * bar clicks. Uses the active notebook theme tokens so every paper theme
 * (linen, blossom, mocha, icy, etc.) flips seamlessly.
 */
export function NotebookFlipOverlay() {
  const [flip, setFlip] = useState<FlipState>({
    id: 0,
    direction: "forward",
    active: false,
  });

  useEffect(() => subscribePageFlip(setFlip), []);

  if (!flip.active) return null;

  const isBackward = flip.direction === "backward";
  const isClose = flip.direction === "close";

  const leafClass = isBackward
    ? "notebook-leaf notebook-leaf-backward"
    : isClose
      ? "notebook-leaf notebook-leaf-close"
      : "notebook-leaf notebook-leaf-forward";

  const sweepClass = isBackward
    ? "notebook-sweep notebook-sweep-backward"
    : "notebook-sweep notebook-sweep-forward";

  return (
    <div
      key={flip.id}
      aria-hidden="true"
      className="notebook-flip-stage pointer-events-none fixed inset-0 z-[9990] overflow-hidden"
    >
      {/* Feathered paper veil masking the route swap behind the turning leaf */}
      <div className={sweepClass} />

      {/* Center binding crease for open-spread flips */}
      {!isClose && <div className="notebook-spine-crease-center" />}

      {isClose ? (
        <>
          {/* Two-sided turning cotton sheet */}
          <div className={leafClass}>
            <div className="notebook-face notebook-face-front">
              <div className="notebook-ruled-lines" />
              <div className="notebook-margin-rule" />
              <div className="notebook-inner-gutter" />
              <div className="notebook-leaf-specular" />
            </div>

            <div className="notebook-face notebook-face-back">
              <div className="notebook-ruled-lines" />
              <div className="notebook-margin-rule-back" />
              <div className="notebook-inner-gutter-back" />
              <div className="notebook-leaf-specular" />
            </div>
          </div>
        </>
      ) : (
        <div className="curl-wrap" style={isBackward ? { transform: "scaleX(-1)" } : undefined}>
          <div className="curl-shadow" />
          <div className="curl-hinge">
            <Strip i={0} />
          </div>
        </div>
      )}

      {/* Subtle oxblood bookmark ribbon flicker near the spine */}
      <div className={`notebook-ribbon ${isClose ? "left-6" : "left-1/2 -translate-x-1/2"}`} />
    </div>
  );
}
