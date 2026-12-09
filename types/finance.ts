export type TransactionType = "income" | "expense";

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
  is_default: boolean;
  created_at: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: string; // the API returns decimals as strings, e.g. "2500.00"
  name?: string | null; // short title; older transactions have none
  description: string | null; // optional longer text
  payment_method: string;
  created_at: string;
  updated_at: string;
  category: Category | null;
}

export interface TransactionSummary {
  month: string; // "YYYY-MM"
  income: number;
  expenses: number;
  balance: number;
  transactions: Transaction[];
}

export interface TransactionPayload {
  type: TransactionType;
  amount: number;
  name: string;
  description?: string;
  payment_method: string;
  category_id: string;
}

export interface BudgetBase {
  id: string;
  monthly_limit: string; // decimal string, e.g. "15000.00"
  month: string; // "2026-11-01"
  alert_enabled: boolean;
  created_at: string;
  updated_at: string;
  category: Category;
}

/** Budget as returned by GET /budgets?month=YYYY-MM (includes live spending numbers) */
export interface Budget extends BudgetBase {
  spent: number;
  remaining: number;
  percentage: number;
  alert_triggered: boolean;
}

export interface CreateBudgetPayload {
  category_id: string;
  month: string; // "YYYY-MM"
  monthly_limit: number;
  alert_enabled: boolean;
}

export interface UpdateBudgetPayload {
  monthly_limit: number;
  alert_enabled: boolean;
}

export type GoalStatus = "in_progress" | "completed" | "achieved" | "canceled";

export interface Goal {
  id: string;
  name: string;
  description: string | null;
  target_amount: string; // "120000.00"
  current_amount: string; // "0.00"
  target_date?: string | null; // returned by the API but not used by the front
  icon: string; // exact lucide-react icon name, e.g. "Laptop"
  status: GoalStatus;
  created_at: string;
  updated_at: string;
}

export interface GoalPayload {
  name: string;
  description?: string;
  target_amount: number;
  icon: string;
}

/** Body of PATCH /goals/{id}. Send only the fields that change. */
export type GoalUpdatePayload = Partial<GoalPayload> & { status?: GoalStatus };

export interface GoalMoneyPayload {
  amount: number;
  note?: string;
}

export interface GoalHistoryEntry {
  id: string;
  type: "deposit" | "withdraw";
  amount: string;
  note: string | null;
  created_at: string;
}

export interface DashboardSpendingItem {
  category: string;
  amount: number;
  percentage: number;
}

// `name` is already part of Transaction
export type DashboardTransaction = Transaction;

export interface DashboardSummary {
  month: string;
  initial_balance: number;
  current_balance: number;
  income: number;
  expenses: number;
  savings: number;
  savings_rate: number;
  goals: { active_count: number; saved: number; target: number };
  spending_by_category: DashboardSpendingItem[]; // sorted by amount (highest first)
  recent_transactions: DashboardTransaction[];
}

export interface YearlyMonth {
  month: number; // 1-12
  month_name: string;
  income: number;
  expenses: number;
}

export interface YearlyReport {
  year: number;
  months: YearlyMonth[];
}

export type InsightType = "unusual_spending" | "saving_tip" | "budget_alert";

export interface AiInsight {
  type: InsightType | string;
  title: string;
  message: string;
}

export interface InsightsResponse {
  insights: AiInsight[];
}

export interface InsightsPayload {
  month: string;
  language?: string;
  transactions?: Transaction[] | unknown[];
  budgets?: Budget[] | unknown[];
  goals?: Goal[] | unknown[];
  summary?: DashboardSummary | unknown;
}
