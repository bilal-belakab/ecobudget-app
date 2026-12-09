"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Loader2, RotateCcw, Trash2, X } from "lucide-react";

import { EASE_OUT } from "@/components/motion/primitives";
import { useLanguage } from "@/context/language-context";
import { useUndo } from "@/context/undo-context";

export function UndoToast() {
  const { dict } = useLanguage();
  const { activeUndo, undoing, triggerUndo, dismissUndo } = useUndo();
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    if (!activeUndo) {
      setProgress(100);
      return;
    }

    const duration = activeUndo.timeoutMs ?? 6000;
    const intervalMs = 50;
    const step = (intervalMs / duration) * 100;

    setProgress(100);
    const interval = setInterval(() => {
      setProgress((prev) => {
        const next = prev - step;
        return next <= 0 ? 0 : next;
      });
    }, intervalMs);

    return () => clearInterval(interval);
  }, [activeUndo]);

  return (
    <AnimatePresence>
      {activeUndo && (
        <motion.div
          key={activeUndo.id}
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.96 }}
          transition={{ duration: 0.2, ease: EASE_OUT }}
          className="fixed bottom-4 sm:bottom-6 left-1/2 z-[100] -translate-x-1/2 w-[calc(100vw-2rem)] sm:w-auto max-w-md"
        >
          <div className="relative flex w-full sm:min-w-[340px] max-w-md items-center justify-between gap-3 overflow-hidden rounded-xl border border-white/10 bg-slate-900 px-4 py-3 text-white shadow-2xl dark:border-white/15 dark:bg-zinc-900">
            <div className="flex items-center gap-2.5 min-w-0 pe-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-slate-300">
                <Trash2 className="h-4 w-4" />
              </div>
              <span className="truncate text-xs font-medium text-slate-100">
                {activeUndo.message}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={triggerUndo}
                disabled={undoing}
                className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-on-primary shadow-sm transition-all hover:bg-primary-container active:scale-95 disabled:opacity-50"
              >
                {undoing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RotateCcw className="h-3.5 w-3.5" />
                )}
                <span>{dict.common.undo}</span>
              </button>
              <button
                type="button"
                onClick={dismissUndo}
                disabled={undoing}
                aria-label={dict.common.dismissUndo}
                className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Progress bar countdown */}
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/10">
              <div
                className="h-full bg-primary transition-all duration-75 ease-linear"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
