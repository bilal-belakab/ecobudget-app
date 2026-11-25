"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useReducedMotion } from "motion/react";

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export const SPRING_SNAPPY = {
  type: "spring" as const,
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export const SPRING_GENTLE = {
  type: "spring" as const,
  stiffness: 300,
  damping: 28,
};

/** Subtle entrance transition for route pages. */
export function PageEnter({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: EASE_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Coordinates staggered entrances for child `StaggerItem` elements. */
export function StaggerContainer({
  children,
  className,
  stagger = 0.045,
}: {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      animate="show"
      variants={{
        hidden: {},
        show: {
          transition: {
            staggerChildren: stagger,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 10 },
        show: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.28, ease: EASE_OUT },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Smoothly interpolates numeric values on mount and updates. */
export function AnimatedNumber({
  value,
  format = (v) => String(Math.round(v)),
  duration = 0.45,
  className,
}: {
  value: number;
  format?: (v: number) => string;
  duration?: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const safeValue = Number.isFinite(value) ? value : 0;
  const [display, setDisplay] = useState(0);
  const prevRef = useRef<number>(0);

  useEffect(() => {
    if (prefersReduced) {
      prevRef.current = safeValue;
      return;
    }

    const from = prevRef.current;
    if (from === safeValue) {
      return;
    }

    const controls = animate(from, safeValue, {
      duration,
      ease: EASE_OUT,
      onUpdate: (latest) => {
        prevRef.current = latest;
        setDisplay(latest);
      },
      onComplete: () => {
        prevRef.current = safeValue;
        setDisplay(safeValue);
      },
    });

    return () => controls.stop();
  }, [safeValue, duration, prefersReduced]);

  return <span className={className}>{format(prefersReduced ? safeValue : display)}</span>;
}

/** Progress bar that smoothly fills from 0 on mount and animates width changes. */
export function AnimatedProgressBar({
  percentage,
  className = "h-2.5 w-full overflow-hidden rounded-full bg-surface-container",
  barClassName = "h-full rounded-full bg-primary",
}: {
  percentage: number;
  className?: string;
  barClassName?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percentage) ? percentage : 0));

  return (
    <div className={className}>
      <motion.div
        className={barClassName}
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.55, ease: EASE_OUT }}
      />
    </div>
  );
}

type AnimatedModalProps = {
  open: boolean;
  onBackdropClick?: () => void;
  zIndexClass?: string;
  backdropClassName?: string;
  panelClassName: string;
  role?: "dialog" | "alertdialog";
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  children: React.ReactNode;
};

/**
 * Shared modal overlay + dialog container with synchronized enter/exit animations.
 */
export function AnimatedModal({
  open,
  onBackdropClick,
  zIndexClass = "z-[60]",
  backdropClassName = "bg-black/70 p-space-md backdrop-blur-sm",
  panelClassName,
  role = "dialog",
  ariaLabelledBy,
  ariaDescribedBy,
  children,
}: AnimatedModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
          className={`fixed inset-0 ${zIndexClass} flex items-center justify-center overflow-y-auto ${backdropClassName}`}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              onBackdropClick?.();
            }
          }}
        >
          <motion.div
            role={role}
            aria-modal="true"
            aria-labelledby={ariaLabelledBy}
            aria-describedby={ariaDescribedBy}
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className={panelClassName}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
