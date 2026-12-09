"use client";

import { FormEvent, ReactNode, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";

import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { EASE_OUT } from "@/components/motion/primitives";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLanguage } from "@/context/language-context";
import { formatMessage } from "@/lib/i18n";
import type { TranslationDictionary } from "@/lib/i18n/types";
import { register } from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/api/client";
import { saveSession } from "@/lib/auth";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputClass =
  "h-10 rounded-xl ps-10 text-sm focus-visible:border-primary focus-visible:ring-primary/20";

const MIN_LENGTH = 8;

const COMMON_PASSWORDS = new Set([
  "12345678",
  "123456789",
  "1234567890",
  "password",
  "password1",
  "password123",
  "qwerty123",
  "qwertyuiop",
  "azertyuiop",
  "iloveyou",
  "abc12345",
  "11111111",
  "00000000",
]);

type Strength = {
  level: 0 | 1 | 2 | 3;
  acceptable: boolean;
  label: string;
  hint: string;
  barColor: string;
  textColor: string;
};

function getStrength(value: string, dict: TranslationDictionary): Strength {
  if (value.length === 0) {
    return {
      level: 0,
      acceptable: false,
      label: "",
      hint: formatMessage(dict.auth.strengthAtLeast, { min: MIN_LENGTH }),
      barColor: "bg-slate-200",
      textColor: "",
    };
  }

  if (value.length < MIN_LENGTH) {
    const left = MIN_LENGTH - value.length;
    return {
      level: 0,
      acceptable: false,
      label: dict.auth.strengthTooShort,
      hint: formatMessage(
        left === 1
          ? dict.auth.strengthMoreCharsOne
          : dict.auth.strengthMoreCharsMany,
        { count: left }
      ),
      barColor: "bg-slate-200",
      textColor: "text-red-500",
    };
  }

  const lower = value.toLowerCase();
  const allSameChar = /^(.)\1+$/.test(value);
  if (COMMON_PASSWORDS.has(lower) || allSameChar) {
    return {
      level: 1,
      acceptable: false,
      label: dict.auth.strengthTooCommon,
      hint: dict.auth.strengthCommonHint,
      barColor: "bg-red-500",
      textColor: "text-red-500",
    };
  }

  const hasLower = /[a-z]/.test(value);
  const hasUpper = /[A-Z]/.test(value);
  const hasDigit = /\d/.test(value);
  const hasSymbol = /[^A-Za-z0-9]/.test(value);
  const variety = [hasLower, hasUpper, hasDigit, hasSymbol].filter(Boolean).length;
  const score = variety + (value.length >= 12 ? 1 : 0);

  const missing: string[] = [];
  if (!hasUpper) missing.push(dict.auth.strengthAddUpper);
  if (!hasDigit) missing.push(dict.auth.strengthAddDigit);
  if (!hasSymbol) missing.push(dict.auth.strengthAddSymbol);
  const suggestion =
    missing.length > 0
      ? formatMessage(dict.auth.strengthAddTemplate, {
          item: missing[0],
          extra: value.length < 12 ? dict.auth.strengthOrLonger : "",
        })
      : dict.auth.strengthExtraSafety;

  if (score <= 2) {
    return {
      level: 1,
      acceptable: true,
      label: dict.auth.strengthWeak,
      hint: suggestion,
      barColor: "bg-red-500",
      textColor: "text-red-500",
    };
  }
  if (score === 3) {
    return {
      level: 2,
      acceptable: true,
      label: dict.auth.strengthMedium,
      hint: suggestion,
      barColor: "bg-amber-500",
      textColor: "text-amber-500",
    };
  }
  return {
    level: 3,
    acceptable: true,
    label: dict.auth.strengthStrong,
    hint: dict.auth.strengthGreat,
    barColor: "bg-primary",
    textColor: "text-primary",
  };
}

function FieldError({ children }: { children: ReactNode }) {
  return (
    <p className="mt-1.5 flex items-center gap-1 text-xs text-red-600 dark:text-red-400" role="alert">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

type PasswordFieldProps = {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  autoComplete?: string;
  showAriaLabel: string;
  hideAriaLabel: string;
};

function PasswordField({
  id,
  label,
  placeholder,
  value,
  onChange,
  invalid,
  autoComplete = "new-password",
  showAriaLabel,
  hideAriaLabel,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <>
      <Label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
        {label}
      </Label>
      <div className="relative">
        <Lock className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
        <Input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={invalid}
          className={`${inputClass} pe-10`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? hideAriaLabel : showAriaLabel}
          className="absolute inset-y-0 end-0 flex items-center pe-3.5 text-slate-400 hover:text-slate-600 dark:text-zinc-500 dark:hover:text-zinc-300 focus:outline-none"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </>
  );
}

type Errors = {
  fullName?: string;
  email?: string;
  password?: string;
  confirm?: string;
  terms?: string;
};

export default function SignupPage() {
  const router = useRouter();
  const { dict, t } = useLanguage();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const strength = getStrength(password, dict);

  function validate(): Errors {
    const next: Errors = {};
    if (!fullName.trim()) next.fullName = dict.auth.fullNameRequired;
    if (!EMAIL_REGEX.test(email)) next.email = dict.auth.invalidEmailError;
    if (password.length < MIN_LENGTH)
      next.password = t(dict.auth.passwordMinLength, { min: MIN_LENGTH });
    else if (!strength.acceptable)
      next.password = dict.auth.passwordTooCommon;
    if (confirm !== password) next.confirm = dict.auth.passwordsMismatch;
    if (!terms) next.terms = dict.auth.termsRequired;
    return next;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    setApiError(null);

    try {
      const res = await register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
      });
      if (res.token) {
        saveSession(res.token, res.user);
        router.replace("/dashboard?onboarding=1");
      } else {
        router.replace("/login");
      }
    } catch (err) {
      setApiError(getErrorMessage(err));
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-x-hidden bg-slate-50 dark:bg-black p-4 text-slate-800 dark:text-zinc-100 antialiased selection:bg-primary/20 selection:text-primary sm:p-6 lg:p-8">
      <div className="absolute end-4 top-4 z-20 sm:end-6 sm:top-6">
        <LanguageSwitcher variant="pill" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: EASE_OUT }}
        className="my-auto flex w-full max-w-[440px] flex-col items-center"
      >
        {/* Brand header */}
        <Link href="/" className="mb-8 flex items-center gap-3">
          <Image
            src="/icon.png"
            alt={dict.common.appName}
            width={40}
            height={40}
            priority
            className="h-10 w-10 shrink-0 object-contain rounded-xl shadow-md"
          />
          <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-zinc-50">
            {dict.common.appName}
          </span>
        </Link>

        {/* Card */}
        <div className="w-full rounded-2xl border border-slate-200/80 bg-white dark:border-white/10 dark:bg-surface-container-lowest p-6 shadow-xl sm:p-8">
          <div className="mb-6 text-center sm:text-start">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-zinc-50">
              {dict.auth.signupTitle}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
              {dict.auth.signupSubtitle}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Full name */}
            <div>
              <Label htmlFor="fullname" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                {dict.auth.fullNameLabel}
              </Label>
              <div className="relative">
                <User className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
                <Input
                  id="fullname"
                  name="fullname"
                  type="text"
                  autoComplete="name"
                  placeholder={dict.auth.fullNamePlaceholder}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  aria-invalid={!!errors.fullName}
                  className={`${inputClass} pe-3.5`}
                />
              </div>
              {errors.fullName && <FieldError>{errors.fullName}</FieldError>}
            </div>

            {/* Email */}
            <div>
              <Label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                {dict.auth.emailLabel}
              </Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder={dict.auth.emailPlaceholder}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={!!errors.email}
                  className={`${inputClass} pe-3.5`}
                />
              </div>
              {errors.email && <FieldError>{errors.email}</FieldError>}
            </div>

            {/* Password + strength */}
            <div>
              <PasswordField
                id="password"
                label={dict.auth.passwordLabel}
                placeholder={dict.auth.createPasswordPlaceholder}
                value={password}
                onChange={setPassword}
                invalid={!!errors.password}
                showAriaLabel={t(dict.auth.showField, { label: dict.auth.passwordLabel })}
                hideAriaLabel={t(dict.auth.hideField, { label: dict.auth.passwordLabel })}
              />
              {errors.password && <FieldError>{errors.password}</FieldError>}

              <div className="mt-2 space-y-1">
                <div className="grid h-1.5 w-full grid-cols-3 gap-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
                  {[1, 2, 3].map((bar) => (
                    <div
                      key={bar}
                      className={`h-full rounded-full transition-all duration-300 ${
                        strength.level >= bar ? strength.barColor : "bg-slate-200 dark:bg-zinc-700"
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-500">
                  <span>{strength.hint}</span>
                  <span className={`font-medium ${strength.textColor}`}>
                    {strength.label}
                  </span>
                </div>
              </div>
            </div>

            {/* Confirm password */}
            <div>
              <PasswordField
                id="confirm-password"
                label={dict.auth.confirmPasswordLabel}
                placeholder={dict.auth.confirmPasswordPlaceholder}
                value={confirm}
                onChange={setConfirm}
                invalid={!!errors.confirm}
                showAriaLabel={t(dict.auth.showField, { label: dict.auth.confirmPasswordLabel })}
                hideAriaLabel={t(dict.auth.hideField, { label: dict.auth.confirmPasswordLabel })}
              />
              {errors.confirm && <FieldError>{errors.confirm}</FieldError>}
            </div>

            {/* Terms */}
            <div className="pt-1">
              <div className="flex items-start gap-2 text-xs text-slate-600 dark:text-zinc-400">
                <Checkbox
                  id="terms"
                  checked={terms}
                  onCheckedChange={(v) => setTerms(v === true)}
                  aria-invalid={!!errors.terms}
                  className="mt-0.5 data-checked:border-primary data-checked:bg-primary data-[state=checked]:border-primary data-[state=checked]:bg-primary"
                />
                <Label
                  htmlFor="terms"
                  className="text-xs font-normal leading-snug text-slate-600 dark:text-zinc-400"
                >
                  <span>
                    {dict.auth.agreePrefix}{" "}
                    <Link
                      href="/terms"
                      className="font-medium text-primary hover:underline"
                    >
                      {dict.auth.termsOfService}
                    </Link>{" "}
                    {dict.auth.and}{" "}
                    <Link
                      href="/privacy"
                      className="font-medium text-primary hover:underline"
                    >
                      {dict.auth.privacyPolicy}
                    </Link>
                  </span>
                </Label>
              </div>
              {errors.terms && <FieldError>{errors.terms}</FieldError>}
            </div>

            <AnimatePresence>
              {apiError && (
                <motion.div
                  initial={{ opacity: 0, y: -6, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  role="alert"
                  className="flex items-center gap-2 overflow-hidden rounded-xl border border-red-100 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-600"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{apiError}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Submit */}
            <div className="pt-2">
              <Button
                type="submit"
                disabled={loading}
                className="h-10 w-full gap-2 rounded-xl bg-primary text-sm font-semibold text-on-primary shadow-sm hover:bg-primary-container active:scale-[0.99] disabled:cursor-wait disabled:opacity-60 transition-all"
              >
                {loading ? dict.auth.creatingAccount : dict.auth.createAccount}
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              </Button>
            </div>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500 dark:text-zinc-500">
            {dict.auth.haveAccount}
            <Link
              href="/login"
              className="ms-1 font-bold text-primary hover:underline hover:opacity-90"
            >
              {dict.auth.logIn}
            </Link>
          </p>
        </div>

        {/* Footer */}
        <div className="mt-6 flex w-full flex-col items-center justify-between gap-2 px-2 text-xs text-slate-500 dark:text-zinc-500 sm:flex-row">
          <div className="flex items-center gap-1">
            <span>{dict.auth.needHelp}</span>
            <a
              href="mailto:bilal.belakab@gmail.com?subject=EcoBudget%20Support"
              className="font-medium text-primary underline underline-offset-2 hover:opacity-80"
            >
              {dict.auth.contactSupport}
            </a>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-400 dark:text-zinc-600">
            <Link href="/privacy" className="hover:text-slate-600 dark:hover:text-zinc-400">
              {dict.auth.privacyPolicy}
            </Link>
            <span>•</span>
            <Link href="/terms" className="hover:text-slate-600 dark:hover:text-zinc-400">
              {dict.auth.termsOfService}
            </Link>
            <span>•</span>
            <Link href="/security" className="hover:text-slate-600 dark:hover:text-zinc-400">
              {dict.auth.security}
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
