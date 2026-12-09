import { ar } from "@/lib/i18n/dictionaries/ar";
import { en } from "@/lib/i18n/dictionaries/en";
import { fr } from "@/lib/i18n/dictionaries/fr";
import {
  DEFAULT_LOCALE,
  LOCALES,
  type Locale,
  type TranslationDictionary,
} from "@/lib/i18n/types";

export const dictionaries: Record<Locale, TranslationDictionary> = {
  en,
  fr,
  ar,
};

export function isLocale(value: string | null | undefined): value is Locale {
  return !!value && (LOCALES as readonly string[]).includes(value);
}

export function getDictionary(locale: Locale): TranslationDictionary {
  return dictionaries[locale] ?? dictionaries[DEFAULT_LOCALE];
}

export function formatMessage(
  template: string,
  vars?: Record<string, string | number>
): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in vars ? String(vars[key]) : match
  );
}

/**
 * Translates known default category names (stored in English in the DB)
 * while leaving user-created custom category names unchanged.
 */
export function localizeCategoryName(
  name: string | null | undefined,
  dict: TranslationDictionary,
  isDefault?: boolean
): string {
  if (!name) return dict.common.uncategorized;
  const key = name.trim().toLowerCase();
  const translated = dict.defaultCategories[key];
  if (translated && (isDefault === undefined || isDefault)) {
    return translated;
  }
  return name;
}
