"use client";

import { FormEvent, ReactNode, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";

import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { EASE_OUT } from "@/components/motion/primitives";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLanguage } from "@/context/language-context";
import { login } from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/api/client";
import { saveSession } from "@/lib/auth";

type Status = "idle" | "loading" | "error";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function FieldError({ children }: { children: ReactNode }) {
  return (
    <p className="mt-1.5 flex items-center gap-1 text-xs text-red-600 dark:text-red-400" role="alert">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { dict } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const loading = status === "loading";
  const authError = status === "error";

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!EMAIL_REGEX.test(email)) {
      setEmailInvalid(true);
      setStatus("idle");
      return;
    }

    setEmailInvalid(false);
    setStatus("loading");

    try {
      const { user, token } = await login(email, password);
      if (!token) throw new Error("No token returned by the server");
      saveSession(token, user);
      router.replace("/dashboard");
    } catch (err) {
      setErrorMsg(
        getErrorMessage(err, dict.auth.invalidCredentialsFallback)
      );
      setStatus("error");
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-x-hidden bg-slate-50 p-4 text-slate-800 antialiased selection:bg-primary/20 selection:text-primary dark:bg-black dark:text-zinc-100 sm:p-6 lg:p-8">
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
        <div className="w-full rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xl dark:border-white/10 dark:bg-surface-container-lowest sm:p-8">
          <div className="mb-6 text-center sm:text-start">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-zinc-50">
              {dict.auth.loginTitle}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
              {dict.auth.loginSubtitle}
            </p>
          </div>

          <AnimatePresence>
            {authError && (
              <motion.div
                initial={{ opacity: 0, y: -6, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="overflow-hidden"
              >
                <Alert
                  variant="destructive"
                  className="mb-6 rounded-xl border-red-100 bg-red-50 text-red-600 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-400"
                >
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle className="text-xs font-semibold">{errorMsg}</AlertTitle>
                  <AlertDescription className="text-[11px] text-red-500 dark:text-red-400">
                    {dict.auth.credentialsHint}
                  </AlertDescription>
                </Alert>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Email */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <Label htmlFor="email" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                  {dict.auth.emailLabel}
                </Label>
                {emailInvalid && (
                  <span className="text-[11px] font-medium text-red-600 dark:text-red-400">
                    {dict.auth.invalidAddress}
                  </span>
                )}
              </div>
              <div className="relative">
                <Mail className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder={dict.auth.emailPlaceholder}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailInvalid) setEmailInvalid(false);
                  }}
                  aria-invalid={emailInvalid || authError}
                  className="h-10 rounded-xl ps-10 pe-3.5 text-sm focus-visible:border-primary focus-visible:ring-primary/20"
                />
              </div>
              {emailInvalid && <FieldError>{dict.auth.invalidEmailError}</FieldError>}
            </div>

            {/* Password */}
            <div>
              <div className="mb-1.5">
                <Label htmlFor="password" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                  {dict.auth.passwordLabel}
                </Label>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder={dict.auth.passwordPlaceholder}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={authError}
                  className="h-10 rounded-xl ps-10 pe-10 text-sm focus-visible:border-primary focus-visible:ring-primary/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? dict.auth.hidePassword : dict.auth.showPassword}
                  className="absolute inset-y-0 end-0 flex items-center pe-3.5 text-slate-400 hover:text-slate-600 focus:outline-none dark:text-zinc-500 dark:hover:text-zinc-300"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {authError && <FieldError>{dict.auth.incorrectCredentials}</FieldError>}
            </div>

            {/* Submit */}
            <div className="pt-2">
              <Button
                type="submit"
                disabled={loading}
                className="h-10 w-full gap-2 rounded-xl bg-primary text-sm font-semibold text-on-primary shadow-sm hover:bg-primary-container active:scale-[0.99] disabled:cursor-wait disabled:opacity-60 transition-all"
              >
                {loading ? dict.auth.signingIn : dict.auth.signIn}
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              </Button>
            </div>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500 dark:text-zinc-500">
            {dict.auth.noAccount}
            <Link
              href="/signup"
              className="ms-1 font-bold text-primary hover:underline hover:opacity-90"
            >
              {dict.auth.signUp}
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
              {dict.auth.privacy}
            </Link>
            <span>•</span>
            <Link href="/terms" className="hover:text-slate-600 dark:hover:text-zinc-400">
              {dict.auth.terms}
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
