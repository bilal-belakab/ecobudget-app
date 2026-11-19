import { api } from "@/lib/api/client";
import type {
  Goal,
  GoalHistoryEntry,
  GoalMoneyPayload,
  GoalPayload,
  GoalStatus,
  GoalUpdatePayload,
} from "@/types/finance";

// TODO: check these against your backend routes.
// - You wrote ".../diposit" for the deposit route; I assumed that is a typo for "deposit".
const DEPOSIT_PATH = (id: string) => `/goals/${id}/deposit`;

const STATUSES: GoalStatus[] = ["in_progress", "completed", "achieved", "canceled"];

/** GET /goals?status=... */
export async function getGoals(status?: GoalStatus): Promise<Goal[]> {
  const { data } = await api.get<Goal[]>("/goals", {
    params: status ? { status } : undefined,
  });
  return data;
}

/**
 * All goals of every status.
 * One request per status, but only goals whose OWN `status` matches the request are kept,
 * and the final list is de-duplicated by `id`. This way a goal can never appear twice,
 * even if the API ignores or loosely applies the `?status=` filter.
 */
export async function getAllGoals(): Promise<Goal[]> {
  const lists = await Promise.all(
    STATUSES.map(async (status) => {
      const goals = await getGoals(status);
      return goals.filter((g) => g.status === status);
    })
  );

  const byId = new Map<string, Goal>();
  for (const goal of lists.flat()) byId.set(goal.id, goal);
  return Array.from(byId.values());
}

export async function getGoalById(id: string): Promise<Goal> {
  const { data } = await api.get<Goal>(`/goals/${id}`);
  return data;
}

export async function createGoal(payload: GoalPayload): Promise<Goal> {
  const { data } = await api.post<Goal>("/goals", payload);
  return data;
}

export async function updateGoal(id: string, payload: GoalUpdatePayload): Promise<Goal> {
  const { data } = await api.patch<Goal>(`/goals/${id}`, payload);
  return data;
}

export async function depositToGoal(id: string, payload: GoalMoneyPayload): Promise<void> {
  await api.post(DEPOSIT_PATH(id), payload);
}

export async function withdrawFromGoal(id: string, payload: GoalMoneyPayload): Promise<void> {
  await api.post(`/goals/${id}/withdraw`, payload);
}

export async function getGoalHistory(id: string): Promise<GoalHistoryEntry[]> {
  const { data } = await api.get<GoalHistoryEntry[]>(`/goals/${id}/history`);
  return data;
}

export async function cancelGoal(id: string): Promise<void> {
  await api.post(`/goals/${id}/cancel`);
}

export async function reactivateGoal(id: string): Promise<void> {
  await api.post(`/goals/${id}/reactivate`);
}

/** Marks a completed goal as achieved, using the normal update route: PATCH /goals/{id} { status } */
export async function achieveGoal(id: string): Promise<Goal> {
  return updateGoal(id, { status: "achieved" });
}

/** In-progress goals only (own status checked + de-duplicated by id). */
export async function getInProgressGoals(): Promise<Goal[]> {
  const goals = await getGoals("in_progress");
  const byId = new Map<string, Goal>();
  for (const g of goals) if (g.status === "in_progress") byId.set(g.id, g);
  return Array.from(byId.values());
}

/** DELETE /goals/{id} */
export async function deleteGoal(id: string): Promise<void> {
  await api.delete(`/goals/${id}`);
}