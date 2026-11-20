"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  type LucideIcon,
} from "lucide-react";

import { clearSession } from "@/lib/auth";

type NavItem = { label: string; href: string; icon: LucideIcon };

const mainNav: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutGrid },
  { label: "Transactions", href: "/transactions", icon: Receipt },
  { label: "Budgets", href: "/budgets", icon: PieChart },
  { label: "Goals", href: "/goals", icon: Flag },
  { label: "Settings", href: "/settings", icon: Settings },
];

const footerNav: NavItem[] = [
  { label: "Help & Support", href: "/help", icon: HelpCircle },
];

const baseItem =
  "flex items-center gap-space-sm rounded-lg px-space-md py-space-sm transition-colors";
const activeItem =
  "bg-secondary-container font-semibold text-on-secondary-container";
const idleItem =
  "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface";

type SidebarProps = {
  collapsed: boolean;
  onToggle: () => void;
};

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const pathname = usePathname();

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  function renderLink({ label, href, icon: Icon }: NavItem) {
    const active = isActive(href);
    return (
      <Link
        key={href}
        href={href}
        title={collapsed ? label : undefined}
        aria-current={active ? "page" : undefined}
        className={`${baseItem} ${active ? activeItem : idleItem} ${
          collapsed ? "justify-center px-0" : ""
        }`}
      >
        <Icon className="h-5 w-5 shrink-0" />
        {!collapsed && <span className="text-label-lg">{label}</span>}
      </Link>
    );
  }

  function handleLogout() {
    clearSession();
    window.location.href = "/login";
  }

  return (
    <aside
      className={`fixed left-0 top-0 z-50 flex h-full flex-col justify-between bg-surface-container-lowest shadow-[0_1px_8px_rgba(0,0,0,0.04)] dark:border-r dark:border-white/10 transition-[width] duration-200 ${
        collapsed ? "w-20" : "w-64"
      }`}
    >
      <div className="flex flex-col">
        {/* Logo */}
        <Link
          href="/dashboard"
          className={`flex h-20 items-center gap-space-sm ${
            collapsed ? "justify-center" : "px-space-lg"
          }`}
        >
          <Image
            src="/icon.png"
            alt="EcoBudget Logo"
            width={36}
            height={36}
            priority
            className="h-9 w-9 shrink-0 object-contain rounded-xl"
          />
          {!collapsed && (
            <span className="font-headline-sm text-headline-sm font-bold tracking-tight text-on-surface">
              EcoBudget
            </span>
          )}
        </Link>

        <nav className="flex flex-col gap-space-xs px-space-sm pt-space-xs">
          {mainNav.map(renderLink)}
        </nav>
      </div>

      <div className="flex flex-col gap-space-xs px-space-sm pb-space-lg">
        <nav className="flex flex-col gap-space-xs">
          {footerNav.map(renderLink)}

          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? "Log out" : undefined}
            className={`${baseItem} ${idleItem} w-full ${
              collapsed ? "justify-center px-0" : ""
            }`}
          >
            <LogOut className="h-5 w-5 shrink-0" />
            {!collapsed && <span className="text-label-lg">Log out</span>}
          </button>
        </nav>

        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Expand menu" : "Collapse menu"}
          className={`mt-space-xs flex items-center rounded-lg px-space-md py-space-sm text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface ${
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
  );
}