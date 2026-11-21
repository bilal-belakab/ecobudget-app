"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { NotificationToast } from "@/components/notifications/notification-toast";
import { UndoToast } from "@/components/ui/undo-toast";
import { NotificationProvider } from "@/context/notification-context";
import { UndoProvider } from "@/context/undo-context";
import { getToken } from "@/lib/auth";

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [ready, setReady] = useState(false);

  // Route guard: no token -> go to /login
  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
    } else {
      setReady(true);
    }
  }, [router]);

  if (!ready) return null;

  return (
    <UndoProvider>
      <NotificationProvider>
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

          <NotificationToast />
          <UndoToast />
        </div>
      </NotificationProvider>
    </UndoProvider>
  );
}