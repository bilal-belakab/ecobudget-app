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
import { clearSession } from "@/lib/auth";

type NavItem = { label: string; href: string; icon: LucideIcon };

const mainNav: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutGrid },
  { label: "Transactions", href: "/transactions", icon: Receipt },
  { label: "Budgets", href: "/budgets", icon: PieChart },
  { label: "Goals", href: "/goals", icon: Flag },
  { label: "Settings", href: "/settings", icon: Settings },
];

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
  const [helpOpen, setHelpOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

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
            aria-label="Close navigation menu"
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
        className={`fixed left-0 top-0 z-50 flex h-full flex-col justify-between bg-surface-container-lowest shadow-[0_1px_8px_rgba(0,0,0,0.04)] dark:border-r dark:border-white/10 transition-all duration-200 ${
          mobileOpen
            ? "translate-x-0 w-64"
            : "-translate-x-full lg:translate-x-0 " +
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
                alt="EcoBudget Logo"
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
                EcoBudget
              </span>
            </Link>

            <button
              type="button"
              onClick={onMobileClose}
              aria-label="Close menu"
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
              title={collapsed ? "Help & Support" : undefined}
              className={`${baseItem} ${idleItem} w-full ${
                collapsed ? "lg:justify-center lg:px-0" : ""
              }`}
            >
              <HelpCircle className="h-5 w-5 shrink-0" />
              <span className={`text-label-lg ${collapsed ? "lg:hidden" : ""}`}>
                Help & Support
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onMobileClose();
                setLogoutOpen(true);
              }}
              title={collapsed ? "Log out" : undefined}
              className={`${baseItem} ${idleItem} w-full ${
                collapsed ? "lg:justify-center lg:px-0" : ""
              }`}
            >
              <LogOut className="h-5 w-5 shrink-0" />
              <span className={`text-label-lg ${collapsed ? "lg:hidden" : ""}`}>
                Log out
              </span>
            </button>
          </nav>

          <button
            type="button"
            onClick={onToggle}
            aria-label={collapsed ? "Expand menu" : "Collapse menu"}
            className={`mt-space-xs hidden items-center rounded-lg px-space-md py-space-sm text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface lg:flex ${
              collapsed ? "justify-center px-0" : "justify-between"
            }`}
          >
            {!collapsed && (
              <span className="text-label-sm uppercase tracking-wider text-outline">
                Collapse menu
              </span>
            )}
            {collapsed ? (
              <ChevronsRight className="h-5 w-5" />
            ) : (
              <ChevronsLeft className="h-5 w-5" />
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
        title="Log out?"
        message="You will be signed out of your EcoBudget account and returned to the login screen."
        confirmLabel="Log out"
        cancelLabel="Cancel"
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
