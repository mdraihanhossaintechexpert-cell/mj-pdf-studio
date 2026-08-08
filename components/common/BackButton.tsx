"use client";

import { FiArrowLeft } from "react-icons/fi";
import { useSmartBack } from "@/hooks/useSmartBack";
import { cn } from "@/lib/utils/cn";

interface BackButtonProps {
  className?: string;
  fallbackHref?: string;
  label?: string;
}

export function BackButton({
  className,
  fallbackHref = "/",
  label = "Back",
}: BackButtonProps) {
  const goBack = useSmartBack(fallbackHref);

  return (
    <button
      type="button"
      onClick={goBack}
      aria-label="Go back"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-royal-600 transition-colors hover:bg-royal-100/70 active:scale-[0.97] dark:text-royal-200 dark:hover:bg-white/10",
        className
      )}
    >
      <FiArrowLeft size={16} />
      {label}
    </button>
  );
}
