"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Globe } from "lucide-react";

import { EASE_OUT } from "@/components/motion/primitives";
import { useLanguage } from "@/context/language-context";
import { LOCALES, LOCALE_META } from "@/lib/i18n/types";

type LanguageSwitcherProps = {
  variant?: "compact" | "pill";
};

export function LanguageSwitcher({ variant = "compact" }: LanguageSwitcherProps) {
  const { locale, setLocale, dict } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title={dict.nav.switchLanguage}
        aria-label={dict.nav.switchLanguage}
        aria-haspopup="menu"
        aria-expanded={open}
        className={
          variant === "pill"
            ? "flex h-9 items-center gap-1.5 rounded-xl border border-outline-variant/30 bg-surface-container-lowest px-3 text-xs font-semibold text-on-surface shadow-xs transition-colors hover:bg-surface-container-high dark:border-white/10"
            : "flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface active:scale-95"
        }
      >
        <Globe className="h-4 w-4 shrink-0" />
        <span className="font-label-sm text-label-sm font-bold tracking-wide">
          {LOCALE_META[locale].shortLabel}
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -4 }}
            transition={{ duration: 0.14, ease: EASE_OUT }}
            className="absolute end-0 top-full z-50 mt-1.5 w-44 overflow-hidden rounded-xl border border-outline-variant/30 bg-surface-container-lowest py-1 shadow-xl dark:border-white/10"
          >
            {LOCALES.map((code) => {
              const meta = LOCALE_META[code];
              const active = locale === code;
              return (
                <button
                  key={code}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => {
                    setLocale(code);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between px-3 py-2 text-start text-xs transition-colors ${
                    active
                      ? "bg-secondary-container/60 font-semibold text-primary"
                      : "text-on-surface hover:bg-surface-container-low"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="inline-flex w-6 justify-center rounded bg-surface-container px-1 py-0.5 text-[10px] font-bold text-outline">
                      {meta.shortLabel}
                    </span>
                    <span>{meta.nativeLabel}</span>
                  </span>
                  {active && <Check className="h-3.5 w-3.5 shrink-0 text-primary" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
