"use client";

import { useTheme } from "@/contexts/ThemeContext";
import { useEffect, useState } from "react";

interface ThemeToggleProps {
  className?: string;
}

export default function ThemeToggle({ className = "" }: ThemeToggleProps) {
  const { isDark, toggleTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <button
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={`flex h-9 w-9 items-center justify-center rounded-xl text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface ${className}`}
      onClick={toggleTheme}
      suppressHydrationWarning
      title={mounted && isDark ? "Switch to light mode" : "Switch to dark mode"}
      type="button"
    >
      <span className="material-symbols-outlined text-[20px]" suppressHydrationWarning>
        {!mounted ? "dark_mode" : isDark ? "light_mode" : "dark_mode"}
      </span>
    </button>
  );
}
