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
  description: string;
  payment_method: string;
  created_at: string;
  updated_at: string;
  category: Category;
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
  description: string;
  payment_method: string;
  category_id: string;
}