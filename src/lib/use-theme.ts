import { useCallback, useEffect, useRef, useState } from "react";

import {
  DEFAULT_THEME,
  THEMES,
  THEME_STORAGE_KEY,
  isThemeId,
  themeClass,
  type ThemeId,
} from "./themes";

function applyTheme(id: ThemeId) {
  const root = document.documentElement;
  THEMES.forEach((theme) => root.classList.remove(themeClass(theme.id)));
  root.classList.add(themeClass(id));
}

let washTimer: ReturnType<typeof setTimeout> | undefined;

/** Briefly lay a fresh sheet of the new paper over the page on theme change. */
function playWash() {
  const root = document.documentElement;
  root.classList.remove("theme-washing");
  // Force reflow so the animation restarts when switching rapidly.
  void root.offsetWidth;
  root.classList.add("theme-washing");
  if (washTimer) clearTimeout(washTimer);
  washTimer = setTimeout(() => root.classList.remove("theme-washing"), 850);
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemeId>(DEFAULT_THEME);
  const washRef = useRef(false);

  useEffect(() => {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    const next = isThemeId(stored) ? stored : DEFAULT_THEME;
    setTheme(next);
    applyTheme(next);
    washRef.current = true;
  }, []);

  const changeTheme = useCallback((next: ThemeId) => {
    setTheme(next);
    applyTheme(next);
    localStorage.setItem(THEME_STORAGE_KEY, next);
    playWash();
  }, []);

  return { theme, setTheme: changeTheme };
}
