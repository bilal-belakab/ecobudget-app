"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Menu, Moon, Sun } from "lucide-react";

import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { NotificationPopover } from "@/components/notifications/notification-popover";
import { useTheme } from "@/components/theme-provider";
import { useLanguage } from "@/context/language-context";
import { getUser } from "@/lib/auth";

type TopbarProps = {
  collapsed: boolean;
  onMobileMenuToggle: () => void;
};

export function Topbar({ collapsed, onMobileMenuToggle }: TopbarProps) {
  const [name, setName] = useState("");
  const { theme, toggleTheme, mounted } = useTheme();
  const { dict } = useLanguage();

  useEffect(() => {
    setName(getUser()?.full_name ?? "");
  }, []);

  return (
    <header
      className={`fixed end-0 top-0 z-40 flex h-16 lg:h-20 items-center justify-between bg-surface/80 dark:bg-black/80 px-4 sm:px-space-lg shadow-[0_1px_8px_rgba(0,0,0,0.04)] dark:border-b dark:border-white/10 backdrop-blur-xl transition-[left,right] duration-200 start-0 ${
        collapsed ? "lg:start-20" : "lg:start-64"
      }`}
    >
      {/* Mobile brand & hamburger */}
      <div className="flex items-center gap-space-sm lg:hidden">
        <button
          type="button"
          onClick={onMobileMenuToggle}
          aria-label={dict.nav.openMenu}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Link href="/dashboard" className="flex items-center gap-2">
          <Image
            src="/icon.png"
            alt={dict.common.appName}
            width={28}
            height={28}
            priority
            className="h-7 w-7 rounded-lg object-contain"
          />
          <span className="font-headline-sm text-lg font-bold tracking-tight text-on-surface">
            {dict.common.appName}
          </span>
        </Link>
      </div>

      {/* Desktop spacer to keep right controls aligned */}
      <div className="hidden lg:block" />

      {/* End controls */}
      <div className="flex items-center gap-1.5 sm:gap-space-sm">
        <LanguageSwitcher />

        <button
          type="button"
          title={dict.nav.toggleTheme}
          aria-label={dict.nav.toggleTheme}
          onClick={toggleTheme}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface active:scale-95"
        >
          <AnimatePresence mode="wait" initial={false}>
            {mounted && theme === "dark" ? (
              <motion.span
                key="sun"
                initial={{ opacity: 0, rotate: -60, scale: 0.7 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={{ opacity: 0, rotate: 60, scale: 0.7 }}
                transition={{ duration: 0.18 }}
                className="flex items-center justify-center"
              >
                <Sun className="h-5 w-5" />
              </motion.span>
            ) : (
              <motion.span
                key="moon"
                initial={{ opacity: 0, rotate: 60, scale: 0.7 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={{ opacity: 0, rotate: -60, scale: 0.7 }}
                transition={{ duration: 0.18 }}
                className="flex items-center justify-center"
              >
                <Moon className="h-5 w-5" />
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        <NotificationPopover />

        <div className="flex items-center gap-2 ps-1 sm:gap-space-sm sm:ps-space-xs">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary-container text-label-lg font-bold text-on-secondary-container">
            {name.charAt(0).toUpperCase()}
          </div>
          <span className="hidden sm:inline-block max-w-[120px] truncate text-label-lg leading-none text-on-surface">
            {name}
          </span>
        </div>
      </div>
    </header>
  );
}
