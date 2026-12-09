"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronsLeft,
  ChevronsRight,
  Flag,
  HelpCircle,
  LayoutGrid,
  LogOut,
  PieChart,
  Receipt,
  Settings,
  X,
  type LucideIcon,
} from "lucide-react";

import { HelpSupportDialog } from "@/components/layout/help-support-dialog";
import { SPRING_SNAPPY } from "@/components/motion/primitives";
import { ConfirmDialog } from "@/components/transactions/confirm-dialog";
import { useLanguage } from "@/context/language-context";
import { clearSession } from "@/lib/auth";

type NavItem = { label: string; href: string; icon: LucideIcon };

const baseItem =
  "relative flex items-center gap-space-sm rounded-lg px-space-md py-space-sm transition-colors";
const activeItem =
  "font-semibold text-on-secondary-container";
const idleItem =
  "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface";

type SidebarProps = {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
};

export function Sidebar({
  collapsed,
  onToggle,
  mobileOpen,
  onMobileClose,
}: SidebarProps) {
  const pathname = usePathname();
  const { dict } = useLanguage();
  const [helpOpen, setHelpOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const mainNav: NavItem[] = [
    { label: dict.nav.dashboard, href: "/dashboard", icon: LayoutGrid },
    { label: dict.nav.transactions, href: "/transactions", icon: Receipt },
    { label: dict.nav.budgets, href: "/budgets", icon: PieChart },
    { label: dict.nav.goals, href: "/goals", icon: Flag },
    { label: dict.nav.settings, href: "/settings", icon: Settings },
  ];

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  function renderLink({ label, href, icon: Icon }: NavItem) {
    const active = isActive(href);
    return (
      <Link
        key={href}
        href={href}
        onClick={onMobileClose}
        title={collapsed ? label : undefined}
        aria-current={active ? "page" : undefined}
        className={`${baseItem} ${active ? activeItem : idleItem} ${
          collapsed ? "lg:justify-center lg:px-0" : ""
        }`}
      >
        {active && (
          <motion.span
            layoutId="sidebar-active-pill"
            transition={SPRING_SNAPPY}
            className="absolute inset-0 rounded-lg bg-secondary-container"
          />
        )}
        <Icon className="relative z-10 h-5 w-5 shrink-0" />
        <span className={`relative z-10 text-label-lg ${collapsed ? "lg:hidden" : ""}`}>
          {label}
        </span>
      </Link>
    );
  }

  function handleLogout() {
    setLoggingOut(true);
    clearSession();
    window.location.href = "/login";
  }

  return (
    <>
      {/* Mobile backdrop */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            role="button"
            tabIndex={-1}
            aria-label={dict.nav.closeMenu}
            onClick={onMobileClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          />
        )}
      </AnimatePresence>

      <aside
        className={`fixed start-0 top-0 z-50 flex h-full flex-col justify-between bg-surface-container-lowest shadow-[0_1px_8px_rgba(0,0,0,0.04)] dark:border-e dark:border-white/10 transition-all duration-200 ${
          mobileOpen
            ? "translate-x-0 w-64"
            : "max-lg:-translate-x-full max-lg:rtl:translate-x-full lg:translate-x-0 " +
              (collapsed ? "lg:w-20" : "lg:w-64")
        }`}
      >
        <div className="flex flex-col">
          {/* Header with Logo and mobile close button */}
          <div
            className={`flex h-16 lg:h-20 items-center justify-between ${
              collapsed ? "lg:justify-center lg:px-0 px-space-lg" : "px-space-lg"
            }`}
          >
            <Link
              href="/dashboard"
              onClick={onMobileClose}
              className="flex items-center gap-space-sm"
            >
              <Image
                src="/icon.png"
                alt={dict.common.appName}
                width={36}
                height={36}
                priority
                className="h-9 w-9 shrink-0 object-contain rounded-xl"
              />
              <span
                className={`font-headline-sm text-headline-sm font-bold tracking-tight text-on-surface ${
                  collapsed ? "lg:hidden" : ""
                }`}
              >
                {dict.common.appName}
              </span>
            </Link>

            <button
              type="button"
              onClick={onMobileClose}
              aria-label={dict.nav.closeMenu}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex flex-col gap-space-xs px-space-sm pt-space-xs">
            {mainNav.map(renderLink)}
          </nav>
        </div>

        <div className="flex flex-col gap-space-xs px-space-sm pb-space-lg">
          <nav className="flex flex-col gap-space-xs">
            <button
              type="button"
              onClick={() => {
                onMobileClose();
                setHelpOpen(true);
              }}
              title={collapsed ? dict.nav.helpSupport : undefined}
              className={`${baseItem} ${idleItem} w-full ${
                collapsed ? "lg:justify-center lg:px-0" : ""
              }`}
            >
              <HelpCircle className="h-5 w-5 shrink-0" />
              <span className={`text-label-lg ${collapsed ? "lg:hidden" : ""}`}>
                {dict.nav.helpSupport}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onMobileClose();
                setLogoutOpen(true);
              }}
              title={collapsed ? dict.nav.logOut : undefined}
              className={`${baseItem} ${idleItem} w-full ${
                collapsed ? "lg:justify-center lg:px-0" : ""
              }`}
            >
              <LogOut className="h-5 w-5 shrink-0 rtl:rotate-180" />
              <span className={`text-label-lg ${collapsed ? "lg:hidden" : ""}`}>
                {dict.nav.logOut}
              </span>
            </button>
          </nav>

          <button
            type="button"
            onClick={onToggle}
            aria-label={collapsed ? dict.nav.expandMenu : dict.nav.collapseMenu}
            className={`mt-space-xs hidden items-center rounded-lg px-space-md py-space-sm text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface lg:flex ${
              collapsed ? "justify-center px-0" : "justify-between"
            }`}
          >
            {!collapsed && (
              <span className="text-label-sm uppercase tracking-wider text-outline">
                {dict.nav.collapseMenu}
              </span>
            )}
            {collapsed ? (
              <ChevronsRight className="h-5 w-5 rtl:rotate-180" />
            ) : (
              <ChevronsLeft className="h-5 w-5 rtl:rotate-180" />
            )}
          </button>
        </div>
      </aside>

      <HelpSupportDialog
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
      />

      <ConfirmDialog
        open={logoutOpen}
        zIndexClass="z-[70]"
        title={dict.nav.logoutTitle}
        message={dict.nav.logoutMessage}
        confirmLabel={dict.nav.logoutConfirm}
        cancelLabel={dict.common.cancel}
        icon={LogOut}
        loading={loggingOut}
        onConfirm={handleLogout}
        onCancel={() => {
          if (!loggingOut) setLogoutOpen(false);
        }}
      />
    </>
  );
}
