export type FlipDirection = "forward" | "backward" | "close";

export type FlipState = {
  id: number;
  direction: FlipDirection;
  active: boolean;
};

type FlipListener = (state: FlipState) => void;

const NAV_ORDER: ReadonlyArray<string> = [
  "/pov",
  "/theirs",
  "/pairing",
  "/settings",
  "/admin",
  "/pov/new",
];

const FLIP_TOTAL_MS = 760;
const FLIP_SWAP_MS = 320;

let flipCounter = 0;
let swapTimer: ReturnType<typeof setTimeout> | null = null;
let endTimer: ReturnType<typeof setTimeout> | null = null;
let currentState: FlipState = { id: 0, direction: "forward", active: false };
const listeners = new Set<FlipListener>();

function emit(state: FlipState) {
  currentState = state;
  for (const listener of listeners) {
    listener(state);
  }
}

export function subscribePageFlip(listener: FlipListener): () => void {
  listeners.add(listener);
  listener(currentState);
  return () => {
    listeners.delete(listener);
  };
}

export function getFlipDirection(fromPath: string, toPath: string): FlipDirection {
  if (toPath === "/auth") return "close";
  const normalize = (p: string) => {
    const clean = p.replace(/\/+$/, "") || "/";
    if (clean.startsWith("/pov/new")) return "/pov/new";
    if (clean.startsWith("/pov")) return "/pov";
    if (clean.startsWith("/theirs")) return "/theirs";
    if (clean.startsWith("/pairing")) return "/pairing";
    if (clean.startsWith("/settings")) return "/settings";
    if (clean.startsWith("/admin")) return "/admin";
    return clean;
  };
  const fromIdx = NAV_ORDER.indexOf(normalize(fromPath));
  const toIdx = NAV_ORDER.indexOf(normalize(toPath));
  if (fromIdx === -1 || toIdx === -1) return "forward";
  return toIdx < fromIdx ? "backward" : "forward";
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

export function triggerNotebookFlip(
  onMidpoint: () => void | Promise<void>,
  direction: FlipDirection = "forward",
): void {
  if (typeof window === "undefined" || prefersReducedMotion()) {
    void onMidpoint();
    return;
  }

  if (swapTimer) clearTimeout(swapTimer);
  if (endTimer) clearTimeout(endTimer);

  flipCounter += 1;
  const id = flipCounter;

  document.documentElement.classList.add("notebook-flipping");
  document.documentElement.dataset["flipDirection"] = direction;
  emit({ id, direction, active: true });

  swapTimer = setTimeout(() => {
    swapTimer = null;
    void onMidpoint();
  }, FLIP_SWAP_MS);

  endTimer = setTimeout(() => {
    endTimer = null;
    document.documentElement.classList.remove("notebook-flipping");
    delete document.documentElement.dataset["flipDirection"];
    emit({ id, direction, active: false });
  }, FLIP_TOTAL_MS);
}

export function isPlainLeftClick(event: React.MouseEvent): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.shiftKey
  );
}
