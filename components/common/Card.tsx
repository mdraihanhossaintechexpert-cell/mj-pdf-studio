import { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  glass?: boolean;
  hover?: boolean;
}

export function Card({
  children,
  className,
  glass = true,
  hover = false,
  ...rest
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-3xl border shadow-glass",
        glass
          ? "bg-white/60 dark:bg-royal-950/40 backdrop-blur-xl border-white/40 dark:border-white/10"
          : "bg-white dark:bg-royal-900 border-royal-100 dark:border-white/10",
        hover &&
          "transition-all duration-300 hover:shadow-glass-lg hover:-translate-y-1 hover:border-royal-300/60 dark:hover:border-royal-500/40",
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}
