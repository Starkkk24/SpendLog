export type TransactionType = "income" | "expense";
export type SplitType = "lend" | "borrow";

export interface Category {
  id: number;
  name: string;
  icon: string | null;
  user_id: string | null;
}

export interface Split {
  id: number;
  transaction_id: number;
  counterparty_id: number;
  counterparty: string | null;
  amount: number;
  split_type: SplitType;
  settled: boolean;
  settled_at: string | null;
  created_at: string | null;
}

export interface Transaction {
  id: number;
  amount: number;
  transaction_type: TransactionType;
  category_id: number | null;
  category: Category | null;
  note: string | null;
  date: string;
  time: string | null;
  user_id: string;
  created_at: string | null;
  splits: Split[];
}

export interface Counterparty {
  id: number;
  name: string;
  user_id: string;
  created_at: string | null;
  net_balance: number;
  total_lent: number;
  total_borrowed: number;
  splits?: Split[];
}

export interface TransactionListResponse {
  transactions: Transaction[];
  total_income: number;
  total_expense: number;
  net: number;
}

export interface CounterpartyListResponse {
  counterparties: Counterparty[];
  total_lent: number;
  total_borrowed: number;
  net_lending: number;
}

export interface CreateTransactionPayload {
  amount: number;
  transaction_type: TransactionType;
  category_id?: number | null;
  note?: string | null;
  date: string;
  time?: string | null;
  split?: {
    counterparty_id?: number;
    counterparty_name?: string;
    amount: number;
    split_type: SplitType;
  };
}
