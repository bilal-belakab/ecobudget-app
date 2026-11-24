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

interface HelpSupportDialogProps {
  open: boolean;
  onClose: () => void;
}

const FAQS = [
  {
    question: "How is Current Balance calculated?",
    answer:
      "Your Current Balance reflects your starting balance plus total income minus total expenses across your tracked periods.",
  },
  {
    question: "How do I track monthly budgets & goals?",
    answer:
      "Add transactions using the '+ Add transaction' button, then assign categories in the Budgets and Goals tabs to monitor your monthly limits.",
  },
  {
    question: "Why is my Savings Rate negative?",
    answer:
      "A negative savings rate means your expenses exceeded your income for the selected month.",
  },
];

export function HelpSupportDialog({ open, onClose }: HelpSupportDialogProps) {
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

  if (!open) return null;

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText("bilal.belakab@gmail.com");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback if clipboard API is restricted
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
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/60 p-4 sm:p-space-md backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-support-title"
        className="my-auto flex w-full max-w-[540px] max-h-[90vh] flex-col overflow-y-auto rounded-2xl bg-surface-container-lowest shadow-2xl border border-outline-variant/30 animate-in fade-in zoom-in-95 duration-200"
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
                Help & Support
              </h2>
              <p className="text-xs sm:text-sm text-outline">
                Quick guides and support for EcoBudget
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close help dialog"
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
              Frequently Asked Questions
            </span>
            <div className="flex flex-col gap-2">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={faq.question}
                    className="overflow-hidden rounded-xl border border-outline-variant/30 bg-surface-container-low/40 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-surface-container-low"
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
              Need help or have a suggestion? Reach out directly:
            </span>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <span className="font-mono text-xs sm:text-sm font-medium text-on-surface select-all">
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
                      <span className="text-primary">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-outline" />
                      <span>Copy Email</span>
                    </>
                  )}
                </button>
                <a
                  href="mailto:bilal.belakab@gmail.com?subject=EcoBudget%20Support"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary transition-all hover:bg-primary-container shadow-xs"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>Send Email</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-outline-variant/20 bg-surface-container-low/50 px-5 py-3 sm:px-6">
          <div className="flex items-center gap-1.5 text-xs text-outline">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            <span>EcoBudget v1.0</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-surface-container-lowest px-4 py-1.5 text-xs sm:text-sm font-semibold text-on-surface shadow-xs transition-colors hover:bg-surface-container-high"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
