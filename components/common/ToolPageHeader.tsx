import { ReactNode } from "react";
import { BackButton } from "@/components/common/BackButton";

interface ToolPageHeaderProps {
  icon: ReactNode;
  title: string;
  description: string;
}

export function ToolPageHeader({ icon, title, description }: ToolPageHeaderProps) {
  return (
    <div className="mb-10">
      <BackButton className="mb-6 -ml-3" />
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-royal-gradient text-gold-300 shadow-royal-glow">
          {icon}
        </div>
        <h1 className="font-display text-3xl font-bold text-royal-950 dark:text-white">
          {title}
        </h1>
        <p className="mx-auto mt-2 max-w-lg text-sm text-royal-500 dark:text-royal-300">
          {description}
        </p>
      </div>
    </div>
  );
}
