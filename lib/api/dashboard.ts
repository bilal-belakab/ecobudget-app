import { api } from "@/lib/api/client";
import type { DashboardSummary, YearlyReport } from "@/types/finance";

/** month = "YYYY-MM" */
export async function getDashboardSummary(month: string): Promise<DashboardSummary> {
  const { data } = await api.get<DashboardSummary>("/dashboard/summary", {
    params: { month },
  });
  return data;
}

export async function getYearlyReport(year: number): Promise<YearlyReport> {
  const { data } = await api.get<YearlyReport>(`/dashboard/yearly/${year}`);
  return data;
}