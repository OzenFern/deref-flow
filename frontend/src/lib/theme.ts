export type Theme = "light" | "dark";

const STORAGE_KEY = "vite-ui-theme";

export const getTheme = (): Theme => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "light" || stored === "dark") return stored;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

export const applyTheme = (theme: Theme) => {
  const el = document.documentElement;
  el.classList.toggle("dark", theme === "dark");
  el.style.colorScheme = theme;
};

export const setTheme = (theme: Theme) => {
  localStorage.setItem(STORAGE_KEY, theme);
  applyTheme(theme);
};

export const toggleTheme = (): Theme => {
  const next = getTheme() === "dark" ? "light" : "dark";
  setTheme(next);
  return next;
};
