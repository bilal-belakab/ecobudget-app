import { api } from "@/lib/api/client";
import type {
  Transaction,
  TransactionPayload,
  TransactionSummary,
} from "@/types/finance";

/** month = "YYYY-MM" */
export async function getTransactionSummary(
  month: string
): Promise<TransactionSummary> {
  const { data } = await api.get<TransactionSummary>("/transactions/summary", {
    params: { month },
  });
  return {
    ...data,
    income: Number(data.income),
    expenses: Number(data.expenses),
    balance: Number(data.balance),
  };
}

export async function getTransactionById(id: string): Promise<Transaction> {
  const { data } = await api.get<Transaction>(`/transactions/${id}`);
  return data;
}

export async function createTransaction(
  payload: TransactionPayload
): Promise<Transaction> {
  const { data } = await api.post<Transaction>("/transactions", payload);
  return data;
}

export async function updateTransaction(
  id: string,
  payload: TransactionPayload
): Promise<Transaction> {
  const { data } = await api.patch<Transaction>(`/transactions/${id}`, payload);
  return data;
}

export async function deleteTransaction(id: string): Promise<void> {
  await api.delete(`/transactions/${id}`);
}