"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiGrid } from "react-icons/fi";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { cn } from "@/lib/utils/cn";

const NAV_LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/editor", label: "Editor" },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-white/30 dark:border-white/5 bg-white/70 dark:bg-royal-950/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 group">
          <span className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl shadow-royal-glow transition-transform group-hover:scale-105">
            <Image
              src="/mj-digital/logo.png"
              alt="MJ Digital Service logo"
              width={36}
              height={36}
              priority
              className="h-full w-full object-contain"
            />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-royal-900 dark:text-white">
            MJ <span className="text-gold-500">PDF Studio</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 rounded-full border border-royal-100 dark:border-white/10 bg-white/50 dark:bg-white/5 p-1 sm:flex">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-royal-gradient text-white shadow-royal-glow"
                    : "text-royal-600 dark:text-royal-200 hover:bg-royal-100/70 dark:hover:bg-white/10"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/editor"
            className="hidden items-center gap-2 rounded-xl bg-gold-gradient px-4 py-2 text-sm font-semibold text-royal-950 shadow-gold transition-transform hover:scale-105 sm:flex"
          >
            <FiGrid size={16} />
            Open Editor
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
