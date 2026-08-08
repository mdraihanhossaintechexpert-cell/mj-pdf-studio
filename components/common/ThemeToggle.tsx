"use client";

import { FiMoon, FiSun } from "react-icons/fi";
import { useTheme } from "@/context/ThemeContext";
import { cn } from "@/lib/utils/cn";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      onClick={toggleTheme}
      aria-label="Toggle dark mode"
      className={cn(
        "relative flex h-9 w-16 items-center rounded-full border border-royal-200/60 dark:border-white/10 bg-royal-100/70 dark:bg-royal-950/60 px-1 transition-colors",
        className
      )}
    >
      <span
        className={cn(
          "absolute flex h-7 w-7 items-center justify-center rounded-full bg-white dark:bg-gold-gradient shadow-md transition-transform duration-300",
          isDark ? "translate-x-7" : "translate-x-0"
        )}
      >
        {isDark ? (
          <FiMoon className="text-royal-800" size={14} />
        ) : (
          <FiSun className="text-gold-600" size={14} />
        )}
      </span>
    </button>
  );
}
