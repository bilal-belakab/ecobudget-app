"use client";

import { MotionConfig } from "motion/react";

/**
 * Global Motion configuration wrapper.
 * Automatically honors the user's OS-level `prefers-reduced-motion` setting.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
