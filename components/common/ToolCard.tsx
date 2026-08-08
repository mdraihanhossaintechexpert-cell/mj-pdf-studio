"use client";

import Link from "next/link";
import { IconType } from "react-icons";
import { FiArrowUpRight } from "react-icons/fi";
import { motion } from "framer-motion";
import { Card } from "@/components/common/Card";
import { cn } from "@/lib/utils/cn";

interface ToolCardProps {
  title: string;
  description: string;
  href: string;
  Icon: IconType;
  accent?: "royal" | "gold";
}

export function ToolCard({
  title,
  description,
  href,
  Icon,
  accent = "royal",
}: ToolCardProps) {
  return (
    <motion.div
      whileHover={{ y: -6 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
    >
      <Link href={href}>
        <Card
          hover
          className="group relative flex h-full flex-col gap-4 p-6 overflow-hidden"
        >
          <div
            className={cn(
              "flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-lg transition-transform group-hover:scale-110",
              accent === "royal" ? "bg-royal-gradient shadow-royal-glow" : "bg-gold-gradient shadow-gold text-royal-950"
            )}
          >
            <Icon size={22} />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-royal-900 dark:text-white">
              {title}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-royal-500 dark:text-royal-300">
              {description}
            </p>
          </div>
          <FiArrowUpRight
            className="absolute right-5 top-5 text-royal-300 opacity-0 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-1 group-hover:-translate-y-1 dark:text-royal-500"
            size={20}
          />
          <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gold-300/10 blur-2xl" />
        </Card>
      </Link>
    </motion.div>
  );
}
