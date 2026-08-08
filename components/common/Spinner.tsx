import { cn } from "@/lib/utils/cn";

interface SpinnerProps {
  size?: number;
  className?: string;
  label?: string;
}

export function Spinner({ size = 24, className, label }: SpinnerProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div
        style={{ width: size, height: size }}
        className={cn(
          "rounded-full border-[3px] border-royal-200 border-t-royal-600 dark:border-white/10 dark:border-t-gold-400 animate-spin",
          className
        )}
      />
      {label && (
        <p className="text-sm text-royal-500 dark:text-royal-200 animate-pulse">
          {label}
        </p>
      )}
    </div>
  );
}
