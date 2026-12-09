"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Globe,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";

import { AnimatedModal, SPRING_SNAPPY, StaggerContainer, StaggerItem } from "@/components/motion/primitives";
import { CategoryIcon } from "@/components/transactions/category-icon";
import { DiscardChangesDialog } from "@/components/ui/discard-changes-dialog";
import { useLanguage } from "@/context/language-context";
import { useUndo } from "@/context/undo-context";
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
  type CategoryPayload,
} from "@/lib/api/categories";
import { getErrorMessage } from "@/lib/api/client";
import {
  deleteCurrentUser,
  getCurrentUser,
  updateCurrentUser,
  type User,
} from "@/lib/api/users";
import { clearSession } from "@/lib/auth";
import { LOCALES, LOCALE_META } from "@/lib/i18n/types";
import type { Category } from "@/types/finance";

/* -------------------------------------------------------------------------- */
/*  Config & types                                                            */
/* -------------------------------------------------------------------------- */

type CategoryType = Category["type"];

const ICON_NAMES = [
  "ShoppingCart",
  "Utensils",
  "Coffee",
  "Car",
  "Bus",
  "Fuel",
  "Plane",
  "House",
  "Zap",
  "Droplet",
  "Wifi",
  "HeartPulse",
  "GraduationCap",
  "Dumbbell",
  "Film",
  "Gamepad2",
  "ShoppingBag",
  "Shirt",
  "Banknote",
  "PiggyBank",
  "Briefcase",
  "Wallet",
  "Gift",
  "PawPrint",
];

const COLORS = [
  { hex: "#16A34A", key: "green" },
  { hex: "#2563EB", key: "blue" },
  { hex: "#F59E0B", key: "amber" },
  { hex: "#EF4444", key: "red" },
  { hex: "#8B5CF6", key: "violet" },
  { hex: "#00685F", key: "teal" },
  { hex: "#EC4899", key: "pink" },
  { hex: "#64748B", key: "slate" },
] as const;

const NAME_MAX = 40;

/* -------------------------------------------------------------------------- */
/*  Small shared pieces                                                       */
/* -------------------------------------------------------------------------- */

function TypePill({ type }: { type: CategoryType }) {
  const { dict } = useLanguage();
  return type === "income" ? (
    <span className="px-2 py-0.5 rounded-full bg-secondary-fixed/50 text-on-secondary-fixed-variant font-label-sm text-label-sm font-semibold">
      {dict.common.income}
    </span>
  ) : (
    <span className="px-2 py-0.5 rounded-full bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm">
      {dict.common.expense}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Language & Region section                                                 */
/* -------------------------------------------------------------------------- */

function LanguageSection() {
  const { locale, setLocale, dict } = useLanguage();

  return (
    <section
      className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-surface-container-low"
      id="preferences"
    >
      <div className="pb-space-md mb-space-md border-b border-surface-container-low flex items-start justify-between gap-3">
        <div>
          <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface leading-tight">
            {dict.settings.preferencesTitle}
          </h2>
          <p className="font-body-sm text-body-sm text-outline mt-0.5">
            {dict.settings.preferencesSubtitle}
          </p>
        </div>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary-container text-primary">
          <Globe className="h-5 w-5" />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-semibold">
          {dict.settings.languageLabel}
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-sm">
          {LOCALES.map((code) => {
            const meta = LOCALE_META[code];
            const active = locale === code;
            return (
              <button
                key={code}
                type="button"
                aria-pressed={active}
                onClick={() => setLocale(code)}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-start transition-all ${
                  active
                    ? "border-primary bg-secondary-container/40 text-on-surface shadow-xs"
                    : "border-surface-container-high bg-surface-container-low/60 text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                      active
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container-lowest text-outline"
                    }`}
                  >
                    {meta.shortLabel}
                  </span>
                  <div className="min-w-0">
                    <p className="font-label-lg text-label-lg font-bold text-on-surface truncate">
                      {meta.nativeLabel}
                    </p>
                    <p className="font-label-sm text-label-sm text-outline uppercase">
                      {meta.dir}
                    </p>
                  </div>
                </div>
                {active && <Check className="h-4 w-4 shrink-0 text-primary" />}
              </button>
            );
          })}
        </div>

        <p className="font-body-sm text-body-sm text-outline mt-1">
          {dict.settings.languageHint}
        </p>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Profile section                                                           */
/* -------------------------------------------------------------------------- */

function ProfileSection() {
  const { dict } = useLanguage();
  const [user, setUser] = useState<User | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getCurrentUser()
      .then((u) => {
        if (cancelled) return;
        setUser(u);
        setFullName(u.full_name);
        setEmail(u.email);
      })
      .catch((e) => !cancelled && setError(getErrorMessage(e, dict.settings.loadProfileError)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [dict.settings.loadProfileError]);

  const dirty = user !== null && (fullName.trim() !== user.full_name || email.trim() !== user.email);
  const valid = fullName.trim().length > 0 && /^\S+@\S+\.\S+$/.test(email.trim());

  const handleSave = async () => {
    if (!dirty || !valid) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const updated = await updateCurrentUser({
        full_name: fullName.trim(),
        email: email.trim(),
      });
      setUser(updated);
      setFullName(updated.full_name);
      setEmail(updated.email);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      setError(getErrorMessage(e, dict.settings.saveProfileError));
    } finally {
      setSaving(false);
    }
  };

  const initial = (user?.full_name ?? fullName).trim().charAt(0).toUpperCase() || "?";

  return (
    <section
      className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-surface-container-low"
      id="profile"
    >
      <div className="pb-space-md mb-space-md border-b border-surface-container-low">
        <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface leading-tight">
          {dict.settings.profileTitle}
        </h2>
        <p className="font-body-sm text-body-sm text-outline mt-0.5">
          {dict.settings.profileSubtitle}
        </p>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-outline py-6">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="font-body-sm text-body-sm">{dict.settings.loadingProfile}</span>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-space-md mb-space-lg">
            <div className="w-16 h-16 rounded-full bg-primary/10 text-primary border border-primary/20 flex items-center justify-center font-bold text-2xl select-none flex-shrink-0">
              {initial}
            </div>
            <div className="min-w-0">
              <h3 className="font-headline-sm text-headline-sm font-bold text-on-surface truncate">
                {user?.full_name}
              </h3>
              <p className="font-body-sm text-body-sm text-outline truncate">{user?.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="full-name"
                className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-semibold"
              >
                {dict.settings.fullNameLabel}
              </label>
              <input
                id="full-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-surface-container-low text-on-surface font-body-md text-body-md focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="email"
                className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-semibold"
              >
                {dict.settings.emailLabel}
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-surface-container-low text-on-surface font-body-md text-body-md focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 sm:gap-space-md mt-space-lg pt-space-md border-t border-surface-container-low">
            <AnimatePresence mode="wait">
              {error && (
                <motion.span
                  key="profile-error"
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  className="sm:me-auto flex items-center gap-1.5 text-error font-label-md text-label-md font-semibold"
                >
                  <AlertTriangle className="w-4 h-4" />
                  {error}
                </motion.span>
              )}
              {saved && !error && (
                <motion.span
                  key="profile-saved"
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  className="sm:me-auto flex items-center gap-1.5 text-primary font-label-md text-label-md font-semibold"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {dict.settings.changesSaved}
                </motion.span>
              )}
            </AnimatePresence>
            {dirty && (
              <button
                type="button"
                onClick={() => {
                  setFullName(user?.full_name ?? "");
                  setEmail(user?.email ?? "");
                }}
                disabled={saving}
                className="px-4 py-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-lg text-label-lg font-medium transition-all"
              >
                {dict.settings.discardChanges}
              </button>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={!dirty || !valid || saving}
              className="px-5 py-2.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-lg text-label-lg font-semibold shadow-sm transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
            >
              {saving ? <Loader2 className="w-[18px] h-[18px] animate-spin" /> : <Check className="w-[18px] h-[18px]" />}
              {dict.common.saveChanges}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Category modal (create + edit)                                            */
/* -------------------------------------------------------------------------- */

interface CategoryModalProps {
  open: boolean;
  category: Category | null;
  existing: Category[];
  onClose: () => void;
  onSaved: () => void;
}

function CategoryModal({ open, category, existing, onClose, onSaved }: CategoryModalProps) {
  const { dict } = useLanguage();
  const isEdit = category !== null;
  const [name, setName] = useState(category?.name ?? "");
  const [type, setType] = useState<CategoryType>(category?.type ?? "expense");
  const [icon, setIcon] = useState(category?.icon ?? "ShoppingBag");
  const [color, setColor] = useState((category?.color ?? "#00685F").toUpperCase());
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [showDiscard, setShowDiscard] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(category?.name ?? "");
    setType(category?.type ?? "expense");
    setIcon(category?.icon ?? "ShoppingBag");
    setColor((category?.color ?? "#00685F").toUpperCase());
    setTouched(false);
    setSaving(false);
    setServerError(null);
    setShowDiscard(false);
  }, [open, category]);

  const trimmed = name.trim();
  const duplicate = existing.some(
    (c) => c.id !== category?.id && c.type === type && c.name.trim().toLowerCase() === trimmed.toLowerCase(),
  );
  const nameError = !touched
    ? null
    : trimmed.length === 0
      ? dict.settings.categoryNameRequired
      : duplicate
        ? dict.settings.categoryDuplicate
        : null;

  const matchedColor = COLORS.find((c) => c.hex === color);
  const colorName = matchedColor
    ? dict.settings.colors[matchedColor.key]
    : dict.settings.colorCustom;

  const isDirty = useMemo(() => {
    if (category) {
      return (
        name !== category.name ||
        type !== category.type ||
        icon !== category.icon ||
        color !== category.color.toUpperCase()
      );
    }
    return (
      name.trim() !== "" ||
      type !== "expense" ||
      icon !== "ShoppingBag" ||
      color !== "#00685F"
    );
  }, [category, name, type, icon, color]);

  function requestClose() {
    if (saving) return;
    if (isDirty) {
      setShowDiscard(true);
    } else {
      onClose();
    }
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) {
        if (showDiscard) {
          setShowDiscard(false);
        } else {
          requestClose();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, saving, isDirty, showDiscard]);

  const handleSave = async () => {
    setTouched(true);
    setServerError(null);
    if (trimmed.length === 0 || duplicate) return;

    const payload: CategoryPayload = { name: trimmed, type, icon, color };
    setSaving(true);
    try {
      if (isEdit) {
        await updateCategory(category.id, payload);
      } else {
        await createCategory(payload);
      }
      onSaved();
    } catch (e) {
      setServerError(getErrorMessage(e, dict.settings.categorySaveError));
      setSaving(false);
    }
  };

  return (
    <>
      <AnimatedModal
        open={open}
        zIndexClass="z-50"
        backdropClassName="bg-black/70 p-3 sm:p-6 backdrop-blur-sm"
        onBackdropClick={() => !saving && requestClose()}
        ariaLabelledBy="category-modal-title"
        panelClassName="relative w-full max-w-[560px] max-h-[90vh] overflow-y-auto bg-surface-container-lowest rounded-2xl shadow-2xl my-auto"
      >
        <div className="p-5 sm:p-7 flex flex-col gap-5 sm:gap-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <h2
                  id="category-modal-title"
                  className="font-headline-sm text-headline-sm font-bold text-on-surface tracking-tight"
                >
                  {isEdit ? dict.settings.editCategoryTitle : dict.settings.newCategoryTitle}
                </h2>
                <p className="font-body-sm text-body-sm text-outline mt-0.5">
                  {dict.settings.categoryModalSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={requestClose}
                disabled={saving}
                title={dict.common.close}
                aria-label={dict.common.close}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-outline hover:text-on-surface hover:bg-surface-container-low transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

          {/* Live preview */}
          <div className="p-3.5 sm:p-4 rounded-xl bg-surface-container-low/70 flex items-center gap-3.5">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-sm transition-colors duration-300 flex-shrink-0"
              style={{ backgroundColor: color }}
            >
              <CategoryIcon name={icon} className="w-[26px] h-[26px]" />
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h4 className="font-headline-sm text-headline-sm font-bold text-on-surface truncate">
                  {trimmed || dict.settings.categoryNamePreviewFallback}
                </h4>
                <span
                  className={`px-2 py-0.5 rounded-md font-label-sm text-label-sm font-bold shadow-sm ${
                    type === "income"
                      ? "bg-secondary-container text-on-secondary-container"
                      : "bg-surface-container-lowest text-primary"
                  }`}
                >
                  {type === "income" ? dict.common.income : dict.common.expense}
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-outline truncate mt-0.5">
                {dict.settings.categoryPreviewNote}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-4 sm:gap-5">
            {/* Name */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="category-name-input"
                  className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-bold flex items-center gap-1"
                >
                  {dict.settings.categoryNameLabel} <span className="text-error font-bold">*</span>
                </label>
                <span className="font-label-sm text-label-sm text-outline">
                  {name.length}/{NAME_MAX}
                </span>
              </div>
              <div className="relative">
                <input
                  id="category-name-input"
                  type="text"
                  value={name}
                  maxLength={NAME_MAX}
                  autoFocus
                  placeholder={dict.settings.categoryNamePlaceholder}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={() => setTouched(true)}
                  className={`w-full h-11 px-3.5 py-2.5 rounded-xl bg-surface-container-lowest text-on-surface font-body-md text-body-md shadow-sm transition-all outline-none border focus:ring-2 placeholder:text-outline/60 ${
                    nameError
                      ? "border-error focus:border-error focus:ring-error/20 pe-10"
                      : "border-outline-variant/60 focus:border-primary focus:ring-primary/20"
                  }`}
                />
                {nameError && (
                  <AlertTriangle className="w-5 h-5 text-error absolute end-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
              </div>
              {nameError && (
                <div className="flex items-center gap-1.5 text-error mt-0.5">
                  <span className="font-label-sm text-label-sm font-semibold">{nameError}</span>
                </div>
              )}
            </div>

            {/* Type */}
            <div className="flex flex-col gap-1.5">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-bold">
                {dict.settings.transactionTypeLabel}
              </span>
              <div className="grid grid-cols-2 p-1 bg-surface-container-low rounded-xl" role="radiogroup">
                {(["expense", "income"] as const).map((tVal) => {
                  const active = type === tVal;
                  const Icon = tVal === "expense" ? TrendingDown : TrendingUp;
                  return (
                    <button
                      key={tVal}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setType(tVal)}
                      className={`py-2 rounded-lg font-label-md text-label-md transition-all flex items-center justify-center gap-1.5 ${
                        active
                          ? "font-bold shadow-sm bg-surface-container-lowest text-on-surface"
                          : "font-medium text-outline hover:text-on-surface"
                      }`}
                    >
                      <Icon className={`w-[18px] h-[18px] ${tVal === "expense" ? "text-error" : "text-primary"}`} />
                      {tVal === "expense" ? dict.common.expense : dict.common.income}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Icon picker */}
            <div className="flex flex-col gap-2">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-bold">
                {dict.settings.selectIconLabel}
              </span>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 p-2.5 bg-surface-container-low/60 rounded-2xl max-h-[178px] overflow-y-auto">
                {ICON_NAMES.map((n) => {
                  const active = icon === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      title={n}
                      aria-pressed={active}
                      onClick={() => setIcon(n)}
                      className={`aspect-square rounded-xl flex items-center justify-center transition-all ${
                        active
                          ? "bg-primary text-on-primary shadow-sm scale-105"
                          : "bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container hover:scale-105"
                      }`}
                    >
                      <CategoryIcon name={n} className="w-5 h-5" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Color swatches */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-bold">
                  {dict.settings.categoryColorLabel}
                </span>
                <span className="font-label-sm text-label-sm text-primary font-semibold">{colorName}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 bg-surface-container-low/60 rounded-2xl gap-2 overflow-x-auto">
                {COLORS.map((c) => {
                  const active = color === c.hex;
                  const label = dict.settings.colors[c.key];
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      title={label}
                      aria-label={label}
                      aria-pressed={active}
                      onClick={() => setColor(c.hex)}
                      className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all hover:scale-110 shrink-0 ${
                        active ? "ring-2 ring-offset-2 ring-primary scale-105" : ""
                      }`}
                      style={{ backgroundColor: c.hex }}
                    >
                      <Check className={`w-[18px] h-[18px] text-white ${active ? "opacity-100" : "opacity-0"}`} />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {serverError && (
            <div className="flex items-center gap-1.5 text-error font-label-md text-label-md font-semibold">
              <AlertTriangle className="w-4 h-4" />
              {serverError}
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-surface-container-low">
            <button
              type="button"
              onClick={requestClose}
              disabled={saving}
              className="px-5 py-2.5 rounded-xl font-label-lg text-label-lg font-semibold text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors"
            >
              {dict.common.cancel}
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-2.5 rounded-xl font-label-lg text-label-lg font-semibold bg-primary hover:bg-primary-container text-on-primary shadow-sm flex items-center gap-2 transition-all active:scale-95 disabled:opacity-60 disabled:pointer-events-none"
            >
              {saving ? <Loader2 className="w-[18px] h-[18px] animate-spin" /> : <CheckCircle2 className="w-[18px] h-[18px]" />}
              {isEdit ? dict.common.saveChanges : dict.settings.saveCategory}
            </button>
          </div>
        </div>
      </AnimatedModal>

    <DiscardChangesDialog
      open={showDiscard}
      onKeepEditing={() => setShowDiscard(false)}
      onDiscard={() => {
        setShowDiscard(false);
        onClose();
      }}
    />
  </>
);
}

/* -------------------------------------------------------------------------- */
/*  Delete confirmation                                                       */
/* -------------------------------------------------------------------------- */

function DeleteDialog({
  category,
  onClose,
  onDeleted,
}: {
  category: Category | null;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const { dict, t, categoryLabel } = useLanguage();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { showUndo } = useUndo();

  useEffect(() => {
    if (category) {
      setDeleting(false);
      setError(null);
    }
  }, [category]);

  const handleDelete = async () => {
    if (!category) return;
    setDeleting(true);
    setError(null);
    const target = category;
    try {
      await deleteCategory(target.id);
      onDeleted();
      const displayName = categoryLabel(target.name, target.is_default);
      showUndo({
        message: t(dict.settings.categoryDeletedToast, { name: displayName }),
        onUndo: async () => {
          await createCategory({
            name: target.name,
            type: target.type,
            icon: target.icon,
            color: target.color,
          });
          onDeleted();
          window.dispatchEvent(new CustomEvent("ecobudget:data-changed", { detail: { type: "category" } }));
        },
      });
    } catch (e) {
      setError(getErrorMessage(e, dict.settings.deleteCategoryError));
      setDeleting(false);
    }
  };

  const catName = category ? categoryLabel(category.name, category.is_default) : "";

  return (
    <AnimatedModal
      open={!!category}
      zIndexClass="z-50"
      role="alertdialog"
      backdropClassName="bg-black/70 p-4 backdrop-blur-sm"
      onBackdropClick={() => !deleting && onClose()}
      panelClassName="bg-surface-container-lowest rounded-2xl w-full max-w-sm shadow-xl border border-surface-container overflow-hidden"
    >
        <div className="p-space-lg flex flex-col gap-space-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-error-container text-on-error-container flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>
            <h3 className="font-headline-sm text-headline-sm font-bold text-on-surface">
              {dict.settings.deleteCategoryTitle}
            </h3>
          </div>
          <p className="font-body-md text-body-md text-on-surface-variant">
            {t(dict.settings.deleteCategoryPrompt, { name: catName })}
          </p>
          {error && (
            <div className="flex items-center gap-1.5 text-error font-label-md text-label-md font-semibold">
              <AlertTriangle className="w-4 h-4" />
              {error}
            </div>
          )}
        </div>
        <div className="flex items-center justify-end gap-space-sm px-space-lg py-space-md bg-surface-container-low/50 border-t border-surface-container-low">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-on-surface-variant hover:bg-surface-container font-label-md text-label-md font-semibold transition-colors"
          >
            {dict.common.cancel}
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="px-5 py-2 rounded-lg bg-error hover:bg-error/80 text-on-error font-label-md text-label-md font-semibold shadow-sm transition-all flex items-center gap-2 disabled:opacity-60 disabled:pointer-events-none"
          >
            {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
            {dict.common.delete}
          </button>
        </div>
    </AnimatedModal>
  );
}

/* -------------------------------------------------------------------------- */
/*  Categories section                                                        */
/* -------------------------------------------------------------------------- */

type Filter = "all" | CategoryType;

function CategoriesSection() {
  const { dict, categoryLabel } = useLanguage();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [modal, setModal] = useState<{ open: boolean; category: Category | null }>({
    open: false,
    category: null,
  });
  const [toDelete, setToDelete] = useState<Category | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const all = await getCategories();
      setCategories([
        ...all.filter((c) => c.type === "expense"),
        ...all.filter((c) => c.type === "income"),
      ]);
    } catch (e) {
      setError(getErrorMessage(e, dict.settings.loadCategoriesError));
    } finally {
      setLoading(false);
    }
  }, [dict.settings.loadCategoriesError]);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(
    () => (filter === "all" ? categories : categories.filter((c) => c.type === filter)),
    [categories, filter],
  );

  const closeModal = () => setModal({ open: false, category: null });

  const filterLabels: Record<Filter, string> = {
    all: dict.common.all,
    expense: dict.common.expense,
    income: dict.common.income,
  };

  return (
    <section
      className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-surface-container-low"
      id="categories"
    >
      <div className="flex items-center justify-between gap-space-md pb-space-md mb-space-md border-b border-surface-container-low">
        <div>
          <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface leading-tight">
            {dict.settings.categoriesTitle}
          </h2>
          <p className="font-body-sm text-body-sm text-outline mt-0.5">
            {dict.settings.categoriesSubtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModal({ open: true, category: null })}
          className="px-3.5 py-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold flex items-center gap-1.5 shadow-sm transition-all active:scale-95 shrink-0"
        >
          <Plus className="w-[18px] h-[18px]" />
          {dict.settings.addCategory}
        </button>
      </div>

      {/* Filter */}
      <div className="grid grid-cols-3 p-1 bg-surface-container-low rounded-xl w-full sm:w-fit mb-space-md" role="tablist">
        {(["all", "expense", "income"] as const).map((f) => {
          const active = filter === f;
          return (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(f)}
              className={`relative px-4 py-1.5 rounded-lg font-label-md text-label-md transition-colors ${
                active
                  ? "text-primary font-bold"
                  : "text-outline font-medium hover:text-on-surface"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="settings-cat-filter-pill"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-lg bg-surface-container-lowest shadow-sm"
                />
              )}
              <span className="relative z-10">{filterLabels[f]}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-outline py-6">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="font-body-sm text-body-sm">{dict.settings.loadingCategories}</span>
        </div>
      ) : error ? (
        <div className="flex items-center gap-3 py-4 text-error">
          <AlertTriangle className="w-5 h-5" />
          <span className="font-body-sm text-body-sm font-semibold">{error}</span>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              load();
            }}
            className="ms-auto px-3 py-1.5 rounded-lg bg-surface-container-high text-on-surface font-label-md text-label-md font-semibold hover:bg-surface-container transition-colors"
          >
            {dict.common.tryAgain}
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="py-8 text-center">
          <p className="font-body-md text-body-md text-on-surface-variant">
            {dict.settings.noCategoriesYet}
          </p>
          <button
            type="button"
            onClick={() => setModal({ open: true, category: null })}
            className="mt-2 font-label-lg text-label-lg font-semibold text-primary hover:underline"
          >
            {dict.settings.addFirstCategory}
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[340px] text-start">
            <thead>
              <tr className="text-outline font-label-sm text-label-sm uppercase tracking-wider border-b border-surface-container-low">
                <th className="pb-2.5 font-semibold">{dict.settings.colName}</th>
                <th className="pb-2.5 font-semibold">{dict.settings.colType}</th>
                <th className="pb-2.5 text-end font-semibold">{dict.settings.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-low font-body-sm text-body-sm">
              {visible.map((c) => (
                <tr key={c.id} className="hover:bg-surface-container-low/40 transition-colors">
                  <td className="py-3 pe-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: c.color }}
                      >
                        <CategoryIcon name={c.icon} className="w-[18px] h-[18px]" />
                      </span>
                      <span className="font-bold text-on-surface">
                        {categoryLabel(c.name, c.is_default)}
                      </span>
                    </div>
                  </td>
                  <td className="py-3">
                    <TypePill type={c.type} />
                  </td>
                  <td className="py-3 text-end">
                    {c.is_default ? (
                      <span
                        className="inline-flex items-center justify-end"
                        title={dict.settings.defaultLockedTitle}
                      >
                        <Lock className="w-[18px] h-[18px] text-outline" />
                      </span>
                    ) : (
                      <div className="inline-flex items-center gap-1 justify-end">
                        <button
                          type="button"
                          title={dict.common.edit}
                          aria-label={dict.common.edit}
                          onClick={() => setModal({ open: true, category: c })}
                          className="p-1 rounded text-outline hover:text-primary hover:bg-surface-container transition-colors"
                        >
                          <Pencil className="w-[17px] h-[17px]" />
                        </button>
                        <button
                          type="button"
                          title={dict.common.delete}
                          aria-label={dict.common.delete}
                          onClick={() => setToDelete(c)}
                          className="p-1 rounded text-outline hover:text-error hover:bg-error-container/30 transition-colors"
                        >
                          <Trash2 className="w-[17px] h-[17px]" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <CategoryModal
        open={modal.open}
        category={modal.category}
        existing={categories}
        onClose={closeModal}
        onSaved={() => {
          closeModal();
          load();
        }}
      />

      <DeleteDialog
        category={toDelete}
        onClose={() => setToDelete(null)}
        onDeleted={() => {
          setToDelete(null);
          load();
        }}
      />
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Danger zone (delete account)                                              */
/* -------------------------------------------------------------------------- */

function DeleteAccountDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { dict } = useLanguage();
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirmWord = dict.settings.confirmWord;
  const confirmed = confirmText.trim() === confirmWord;

  useEffect(() => {
    if (open) {
      setConfirmText("");
      setDeleting(false);
      setError(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !deleting && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, deleting, onClose]);

  const handleDelete = async () => {
    if (!confirmed || deleting) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteCurrentUser();
      clearSession();
      window.location.replace("/login");
    } catch (e) {
      setError(getErrorMessage(e, dict.settings.deleteAccountError));
      setDeleting(false);
    }
  };

  return (
    <AnimatedModal
      open={open}
      zIndexClass="z-50"
      role="alertdialog"
      backdropClassName="bg-black/70 p-4 backdrop-blur-sm"
      onBackdropClick={() => !deleting && onClose()}
      ariaLabelledBy="delete-account-title"
      panelClassName="bg-surface-container-lowest rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-xl border border-surface-container"
    >
        <div className="p-space-lg flex flex-col gap-space-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-error-container text-on-error-container flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3
              id="delete-account-title"
              className="font-headline-sm text-headline-sm font-bold text-on-surface"
            >
              {dict.settings.deleteAccountModalTitle}
            </h3>
          </div>

          <p className="font-body-md text-body-md text-on-surface-variant">
            {dict.settings.deleteAccountModalWarning}{" "}
            <span className="font-bold text-on-surface">
              {dict.settings.deleteAccountModalCantUndo}
            </span>
          </p>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="confirm-delete-input"
              className="font-label-md text-label-md text-on-surface-variant"
            >
              {dict.settings.typeToConfirmPrefix}{" "}
              <span className="font-bold text-error">{confirmWord}</span>{" "}
              {dict.settings.typeToConfirmSuffix}
            </label>
            <input
              id="confirm-delete-input"
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleDelete()}
              autoFocus
              autoComplete="off"
              spellCheck={false}
              disabled={deleting}
              className="w-full h-11 px-3.5 rounded-xl bg-surface-container-lowest text-on-surface font-body-md text-body-md outline-none border border-outline-variant/60 focus:border-error focus:ring-2 focus:ring-error/20 transition-all"
            />
          </div>

          {error && (
            <div className="flex items-center gap-1.5 text-error font-label-md text-label-md font-semibold">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-space-sm px-space-lg py-space-md bg-surface-container-low/50 border-t border-surface-container-low">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="w-full sm:w-auto px-4 py-2 rounded-lg text-on-surface-variant hover:bg-surface-container font-label-md text-label-md font-semibold transition-colors disabled:opacity-50 text-center"
          >
            {dict.common.cancel}
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={!confirmed || deleting}
            className="w-full sm:w-auto px-5 py-2 rounded-lg bg-error hover:bg-error/80 text-on-error font-label-md text-label-md font-semibold shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
          >
            {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            {dict.settings.deleteAccountButtonConfirm}
          </button>
        </div>
    </AnimatedModal>
  );
}

function DangerZoneSection() {
  const { dict } = useLanguage();
  const [open, setOpen] = useState(false);

  return (
    <section
      className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-error-container/60"
      id="danger-zone"
    >
      <div className="pb-space-md mb-space-md border-b border-surface-container-low">
        <h2 className="font-headline-sm text-headline-sm font-bold text-error leading-tight">
          {dict.settings.dangerZoneTitle}
        </h2>
        <p className="font-body-sm text-body-sm text-outline mt-0.5">
          {dict.settings.dangerZoneSubtitle}
        </p>
      </div>

      <div className="p-space-md rounded-xl bg-error-container/20 border border-error-container/40 flex flex-col sm:flex-row sm:items-center justify-between gap-space-md">
        <div>
          <span className="font-label-md text-label-md font-bold text-error">
            {dict.settings.deleteAccountLabel}
          </span>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5 max-w-lg">
            {dict.settings.deleteAccountDescription}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="px-4 py-2 rounded-lg bg-error text-on-error font-label-md text-label-md font-semibold hover:bg-error/80 transition-all whitespace-nowrap self-start sm:self-auto flex items-center gap-1.5 shadow-sm active:scale-95"
        >
          <Trash2 className="w-[18px] h-[18px]" />
          {dict.settings.deleteAccountButton}
        </button>
      </div>

      <DeleteAccountDialog open={open} onClose={() => setOpen(false)} />
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export default function SettingsPage() {
  const { dict } = useLanguage();

  return (
    <StaggerContainer className="w-full max-w-3xl mx-auto pt-4 flex flex-col gap-space-lg">
      <StaggerItem className="pb-space-sm border-b border-surface-container">
        <h1 className="font-headline-lg text-headline-lg font-bold text-on-surface tracking-tight">
          {dict.settings.title}
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant mt-1">
          {dict.settings.subtitle}
        </p>
      </StaggerItem>

      <StaggerItem>
        <LanguageSection />
      </StaggerItem>
      <StaggerItem>
        <ProfileSection />
      </StaggerItem>
      <StaggerItem>
        <CategoriesSection />
      </StaggerItem>
      <StaggerItem>
        <DangerZoneSection />
      </StaggerItem>
    </StaggerContainer>
  );
}
