"use client";

import { useEffect, useState } from "react";
import {
  Check,
  ChevronDown,
  Copy,
  HelpCircle,
  Mail,
  X,
} from "lucide-react";

import { AnimatedModal } from "@/components/motion/primitives";
import { useLanguage } from "@/context/language-context";

interface HelpSupportDialogProps {
  open: boolean;
  onClose: () => void;
}

export function HelpSupportDialog({ open, onClose }: HelpSupportDialogProps) {
  const { dict } = useLanguage();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText("bilal.belakab@gmail.com");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = "bilal.belakab@gmail.com";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <AnimatedModal
      open={open}
      zIndexClass="z-[70]"
      backdropClassName="bg-black/60 p-4 sm:p-space-md backdrop-blur-xs"
      onBackdropClick={onClose}
      ariaLabelledBy="help-support-title"
      panelClassName="my-auto flex w-full max-w-[540px] max-h-[90vh] flex-col overflow-y-auto rounded-2xl bg-surface-container-lowest shadow-2xl border border-outline-variant/30"
    >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-outline-variant/20 px-5 pt-5 pb-4 sm:px-6">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary-container text-primary">
              <HelpCircle className="h-6 w-6" />
            </div>
            <div>
              <h2
                id="help-support-title"
                className="font-headline-sm text-lg sm:text-xl font-bold tracking-tight text-on-surface"
              >
                {dict.help.title}
              </h2>
              <p className="text-xs sm:text-sm text-outline">
                {dict.help.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label={dict.common.closeDialog}
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-outline transition-colors hover:bg-surface-container-high hover:text-on-surface"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex flex-col gap-4 p-5 sm:p-6">
          {/* Quick FAQ Section */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-outline">
              {dict.help.faqHeading}
            </span>
            <div className="flex flex-col gap-2">
              {dict.help.faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={faq.question}
                    className="overflow-hidden rounded-xl border border-outline-variant/30 bg-surface-container-low/40 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-start transition-colors hover:bg-surface-container-low"
                    >
                      <span className="text-xs sm:text-sm font-semibold text-on-surface">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-outline transition-transform duration-200 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-outline-variant/20 px-3.5 py-2.5 bg-surface-container-lowest/80 text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Contact & Feedback Section */}
          <div className="flex flex-col gap-2 rounded-xl border border-outline-variant/30 bg-surface-container-low/30 p-3.5">
            <span className="text-xs text-outline">
              {dict.help.contactPrompt}
            </span>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <span dir="ltr" className="font-mono text-xs sm:text-sm font-medium text-on-surface select-all">
                bilal.belakab@gmail.com
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-lowest px-3 py-1.5 text-xs font-semibold text-on-surface transition-all hover:bg-surface-container-high"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-primary" />
                      <span className="text-primary">{dict.help.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-outline" />
                      <span>{dict.help.copyEmail}</span>
                    </>
                  )}
                </button>
                <a
                  href="mailto:bilal.belakab@gmail.com?subject=EcoBudget%20Support"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary transition-all hover:bg-primary-container shadow-xs"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>{dict.help.sendEmail}</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-outline-variant/20 bg-surface-container-low/50 px-5 py-3 sm:px-6">
          <div className="flex items-center gap-1.5 text-xs text-outline">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            <span>{dict.help.version}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-surface-container-lowest px-4 py-1.5 text-xs sm:text-sm font-semibold text-on-surface shadow-xs transition-colors hover:bg-surface-container-high"
          >
            {dict.common.close}
          </button>
        </div>
    </AnimatedModal>
  );
}
