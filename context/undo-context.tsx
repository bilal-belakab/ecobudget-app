"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

export interface UndoItem {
  id: string;
  message: string;
  onUndo: () => Promise<void> | void;
  timeoutMs?: number;
}

interface UndoContextValue {
  activeUndo: UndoItem | null;
  undoing: boolean;
  showUndo: (item: Omit<UndoItem, "id">) => void;
  triggerUndo: () => Promise<void>;
  dismissUndo: () => void;
}

const UndoContext = createContext<UndoContextValue | null>(null);

export function UndoProvider({ children }: { children: React.ReactNode }) {
  const [activeUndo, setActiveUndo] = useState<UndoItem | null>(null);
  const [undoing, setUndoing] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const dismissUndo = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setActiveUndo(null);
    setUndoing(false);
  }, []);

  const showUndo = useCallback(
    ({
      message,
      onUndo,
      timeoutMs = 6000,
    }: Omit<UndoItem, "id">) => {
      if (timerRef.current) clearTimeout(timerRef.current);

      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      setActiveUndo({ id, message, onUndo, timeoutMs });

      timerRef.current = setTimeout(() => {
        setActiveUndo(null);
      }, timeoutMs);
    },
    []
  );

  const triggerUndo = useCallback(async () => {
    if (!activeUndo) return;
    setUndoing(true);
    try {
      await activeUndo.onUndo();
    } finally {
      setUndoing(false);
      dismissUndo();
    }
  }, [activeUndo, dismissUndo]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <UndoContext.Provider
      value={{
        activeUndo,
        undoing,
        showUndo,
        triggerUndo,
        dismissUndo,
      }}
    >
      {children}
    </UndoContext.Provider>
  );
}

export function useUndo() {
  const ctx = useContext(UndoContext);
  if (!ctx) {
    throw new Error("useUndo must be used within an UndoProvider");
  }
  return ctx;
}
