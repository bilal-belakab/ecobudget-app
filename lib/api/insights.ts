import { api } from "@/lib/api/client";
import type { AiInsight, InsightsPayload, InsightsResponse } from "@/types/finance";

/**
 * POST /insights
 * Sends { month, transactions, budgets, goals, summary }
 * Expects { insights: [ { type, title, message } ] }
 */
export async function getAiInsights(payload: InsightsPayload): Promise<AiInsight[]> {
  const { data } = await api.post<InsightsResponse | AiInsight[]>("/insights", payload, {
    timeout: 30000,
  });

  if (Array.isArray(data)) {
    return data;
  }
  if (data && Array.isArray(data.insights)) {
    return data.insights;
  }
  return [];
}
