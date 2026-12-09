"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";

import {
  formatMessage,
  getDictionary,
  isLocale,
  localizeCategoryName,
} from "@/lib/i18n";
import {
  DEFAULT_LOCALE,
  LANGUAGE_STORAGE_KEY,
  LOCALE_META,
  type Locale,
  type TranslationDictionary,
} from "@/lib/i18n/types";

type LanguageContextValue = {
  locale: Locale;
  dir: "ltr" | "rtl";
  intlLocale: string;
  setLocale: (next: Locale) => void;
  dict: TranslationDictionary;
  t: (template: string, vars?: Record<string, string | number>) => string;
  categoryLabel: (
    name: string | null | undefined,
    isDefault?: boolean
  ) => string;
  mounted: boolean;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

const listeners = new Set<() => void>();

function applyDocumentLocale(locale: Locale) {
  const meta = LOCALE_META[locale];
  document.documentElement.lang = locale;
  document.documentElement.dir = meta.dir;
}

function readClientLocale(): Locale {
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isLocale(stored)) return stored;
  } catch {}
  const htmlLang = document.documentElement.lang;
  return isLocale(htmlLang) ? htmlLang : DEFAULT_LOCALE;
}

function subscribeLocale(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === LANGUAGE_STORAGE_KEY) {
      applyDocumentLocale(readClientLocale());
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const subscribeNoop = () => () => {};

/**
 * Syncs with the locale already applied on <html> by the inline boot script in
 * layout.tsx, keeps lang/dir in sync, and persists changes to localStorage.
 */
export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const locale = useSyncExternalStore<Locale>(
    subscribeLocale,
    readClientLocale,
    () => DEFAULT_LOCALE
  );
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );

  const setLocale = useCallback((next: Locale) => {
    applyDocumentLocale(next);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    } catch {}
    listeners.forEach((l) => l());
  }, []);

  const dict = useMemo(() => getDictionary(locale), [locale]);
  const meta = LOCALE_META[locale];

  const categoryLabel = useCallback(
    (name: string | null | undefined, isDefault?: boolean) =>
      localizeCategoryName(name, dict, isDefault),
    [dict]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      locale,
      dir: meta.dir,
      intlLocale: meta.intl,
      setLocale,
      dict,
      t: formatMessage,
      categoryLabel,
      mounted,
    }),
    [locale, meta.dir, meta.intl, setLocale, dict, categoryLabel, mounted]
  );

  return <LanguageContext value={value}>{children}</LanguageContext>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within <LanguageProvider>");
  }
  return ctx;
}
