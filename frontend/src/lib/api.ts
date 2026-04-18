import { supabase } from "./supabase";
import type {
  Category,
  Counterparty,
  CounterpartyListResponse,
  CreateTransactionPayload,
  Split,
  Transaction,
  TransactionListResponse,
} from "@/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL!;

async function authHeaders(): Promise<HeadersInit> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) throw new Error("Not authenticated");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = await authHeaders();
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { ...headers, ...(init.headers || {}) },
  });
  if (!res.ok) {
    let msg = `Request failed: ${res.status}`;
    try {
      const err = await res.json();
      if (err?.error) msg = err.error;
    } catch {}
    throw new Error(msg);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export function getTransactions(month: number, year: number) {
  return request<TransactionListResponse>(
    `/transactions/?month=${month}&year=${year}`,
  );
}

export function createTransaction(data: CreateTransactionPayload) {
  return request<Transaction>("/transactions/", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function deleteTransaction(id: number) {
  return request<{ message: string }>(`/transactions/${id}`, {
    method: "DELETE",
  });
}

export function getCounterparties() {
  return request<CounterpartyListResponse>("/counterparties/");
}

export function createCounterparty(name: string) {
  return request<Counterparty>("/counterparties/", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

export function getCounterpartyDetail(id: number) {
  return request<Counterparty>(`/counterparties/${id}`);
}

export function settleSplit(id: number) {
  return request<Split>(`/counterparties/splits/${id}/settle`, {
    method: "PATCH",
  });
}

// Alias matching the spec's requested name.
export const settlesSplit = settleSplit;

export async function getCategories(): Promise<Category[]> {
  const res = await request<{ categories: Category[] }>("/categories/");
  return res.categories;
}

export function createCategory(name: string, icon: string) {
  return request<Category>("/categories/", {
    method: "POST",
    body: JSON.stringify({ name, icon }),
  });
}
