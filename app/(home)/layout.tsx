import { AppShell } from "@/components/layout/app-shell";

// Every page inside (home)/ (dashboard, transactions, budgets, goals, settings)
// is rendered inside {children}. The sidebar and top bar stay mounted when
// the user navigates between them.
export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}