import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "#/components/ui/button.tsx";
import { getTheme, setTheme, type Theme } from "#/lib/theme.ts";

const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  window.addEventListener("storage", onChange);
  return () => {
    observer.disconnect();
    window.removeEventListener("storage", onChange);
  };
};

export const ThemeToggle = () => {
  const theme = useSyncExternalStore(subscribe, getTheme, () => "light" as Theme);

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
    >
      {theme === "dark" ? <Sun /> : <Moon />}
    </Button>
  );
};
