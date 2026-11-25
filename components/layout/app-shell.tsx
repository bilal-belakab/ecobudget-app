"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { PageEnter } from "@/components/motion/primitives";
import { NotificationToast } from "@/components/notifications/notification-toast";
import { UndoToast } from "@/components/ui/undo-toast";
import { NotificationProvider } from "@/context/notification-context";
import { UndoProvider } from "@/context/undo-context";
import { getToken } from "@/lib/auth";

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [ready, setReady] = useState(false);

  // Route guard: no token -> go to /login
  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
    } else {
      setReady(true);
    }
  }, [router]);

  // Auto-close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  if (!ready) return null;

  return (
    <UndoProvider>
      <NotificationProvider>
        <div className="min-h-screen bg-surface font-body-md text-body-md text-on-surface antialiased">
          <Sidebar
            collapsed={collapsed}
            onToggle={() => setCollapsed((c) => !c)}
            mobileOpen={mobileOpen}
            onMobileClose={() => setMobileOpen(false)}
          />

          <div
            className={`min-h-screen transition-[padding] duration-200 pl-0 ${
              collapsed ? "lg:pl-20" : "lg:pl-64"
            }`}
          >
            <Topbar
              collapsed={collapsed}
              onMobileMenuToggle={() => setMobileOpen((o) => !o)}
            />

            <main className="w-full bg-surface px-4 sm:px-6 lg:px-space-lg pb-space-xl pt-20 lg:pt-24">
              <PageEnter key={pathname}>{children}</PageEnter>
            </main>
          </div>

          <NotificationToast />
          <UndoToast />
        </div>
      </NotificationProvider>
    </UndoProvider>
  );
}
