"use client";

import { useEffect, useState } from "react";
import { Bell, Moon, Sun } from "lucide-react";

import { getUser } from "@/lib/auth";
import { useTheme } from "@/components/theme-provider";

export function Topbar({ collapsed }: { collapsed: boolean }) {
  const [name, setName] = useState("");
  const { theme, toggleTheme, mounted } = useTheme();

  useEffect(() => {
    setName(getUser()?.full_name ?? "");
  }, []);

  return (
    <header
      className={`fixed right-0 top-0 z-40 flex h-20 items-center justify-end bg-surface/80 dark:bg-black/80 px-space-lg shadow-[0_1px_8px_rgba(0,0,0,0.04)] dark:border-b dark:border-white/10 backdrop-blur-xl transition-[left] duration-200 ${
        collapsed ? "left-20" : "left-64"
      }`}
    >
      <div className="flex items-center gap-space-md">
        <button
          type="button"
          title="Toggle theme"
          onClick={toggleTheme}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
        >
          {mounted && theme === "dark" ? (
            <Sun className="h-5 w-5" />
          ) : (
            <Moon className="h-5 w-5" />
          )}
        </button>

        <button
          type="button"
          title="Notifications"
          className="relative flex h-10 w-10 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary" />
        </button>

        <div className="flex items-center gap-space-sm pl-space-xs">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary-container text-label-lg font-bold text-on-secondary-container">
            {name.charAt(0).toUpperCase()}
          </div>
          <span className="text-label-lg leading-none text-on-surface">
            {name}
          </span>
        </div>
      </div>
    </header>
  );
}
