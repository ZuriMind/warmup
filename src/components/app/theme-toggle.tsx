"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // The active theme is only known after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <Button
        variant="ghost"
        size="icon"
        aria-label="Theme"
        disabled
        className="opacity-60"
      >
        <Sun aria-hidden className="h-4 w-4" />
      </Button>
    );
  }

  const current = theme === "system" ? "system" : resolvedTheme;
  const nextTheme =
    theme === "light" ? "dark" : theme === "dark" ? "system" : "light";

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={`Theme: ${current}. Switch to ${nextTheme} mode`}
      title={`Theme: ${current}`}
      onClick={() => setTheme(nextTheme)}
    >
      {theme === "light" ? (
        <Sun aria-hidden className="h-4 w-4" />
      ) : theme === "dark" ? (
        <Moon aria-hidden className="h-4 w-4" />
      ) : (
        <Monitor aria-hidden className="h-4 w-4" />
      )}
    </Button>
  );
}
