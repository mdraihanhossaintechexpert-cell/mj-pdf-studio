import { cn } from "@/lib/utils/cn";

interface ProgressBarProps {
  progress: number;
  label?: string;
  className?: string;
  goldStyle?: boolean;
}

export function ProgressBar({
  progress,
  label,
  className,
  goldStyle = false,
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, progress));

  return (
    <div className={cn("w-full", className)}>
      {label && (
        <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-royal-600 dark:text-royal-200">
          <span>{label}</span>
          <span>{Math.round(clamped)}%</span>
        </div>
      )}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-royal-100 dark:bg-white/10">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-300 ease-out",
            goldStyle ? "bg-gold-gradient" : "bg-royal-gradient"
          )}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
