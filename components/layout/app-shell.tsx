"use client";

import { useState } from "react";

import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-surface font-body-md text-body-md text-on-surface antialiased">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />

      <div
        className={`min-h-screen transition-[padding] duration-200 ${
          collapsed ? "pl-20" : "pl-64"
        }`}
      >
        <Topbar collapsed={collapsed} />

        <main className="w-full bg-surface px-space-lg pb-space-xl pt-20">
          {children}
        </main>
      </div>
    </div>
  );
}