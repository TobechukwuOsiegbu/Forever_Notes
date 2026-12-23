import { useCallback, useMemo, useSyncExternalStore } from "react";

import type { Letter } from "./letters";
import { useNotebook } from "./use-notebook";

const STORAGE_PREFIX = "forever-notes:seen:";
const EMPTY_SEEN: Record<string, string> = {};

const listeners = new Set<() => void>();
const cache = new Map<string, Record<string, string>>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

function letterStamp(letter: Letter): string {
  const latestRevId = letter.revisions[0]?.id ?? "";
  return `${letter.revisions.length}:${letter.editedAt ?? letter.writtenAt}:${latestRevId}`;
}

function readSeen(userId: string): Record<string, string> {
  if (!userId || typeof window === "undefined") return EMPTY_SEEN;
  const cached = cache.get(userId);
  if (cached) return cached;

  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (!raw) {
      cache.set(userId, EMPTY_SEEN);
      return EMPTY_SEEN;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const next: Record<string, string> = {};
      for (const [key, value] of Object.entries(parsed)) {
        if (typeof value === "string") next[key] = value;
      }
      cache.set(userId, next);
      return next;
    }
  } catch {
    // Ignore corrupt localStorage entries
  }

  cache.set(userId, EMPTY_SEEN);
  return EMPTY_SEEN;
}

export function useNotifications() {
  const { data } = useNotebook();
  const userId = data?.profile?.id ?? "";
  const partnerName = data?.partner?.display_name ?? "Your partner";
  const theirs = data?.theirs;

  const seen = useSyncExternalStore(
    subscribe,
    () => readSeen(userId),
    () => EMPTY_SEEN,
  );

  const unread = useMemo(() => {
    if (!userId || !theirs || theirs.length === 0) return [];
    const items: { letter: Letter; isNew: boolean }[] = [];
    for (const letter of theirs) {
      const stamp = letterStamp(letter);
      if (seen[letter.id] !== stamp) {
        const isNew = !letter.editedAt && letter.revisions.length <= 1;
        items.push({ letter, isNew });
      }
    }
    return items;
  }, [userId, theirs, seen]);

  const markSeen = useCallback(
    (letters: Letter[]) => {
      if (!userId || typeof window === "undefined" || letters.length === 0) return;
      const current = readSeen(userId);
      let changed = false;
      const next: Record<string, string> = { ...current };

      for (const letter of letters) {
        const stamp = letterStamp(letter);
        if (next[letter.id] !== stamp) {
          next[letter.id] = stamp;
          changed = true;
        }
      }

      if (!changed) return;
      cache.set(userId, next);
      try {
        window.localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      notify();
    },
    [userId],
  );

  return { unread, markSeen, partnerName };
}
