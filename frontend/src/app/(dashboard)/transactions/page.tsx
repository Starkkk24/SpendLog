"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, LogOut } from "lucide-react";
import { getTransactions } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { CategoryIcon } from "@/lib/category-icon";
import { MONTHS, formatCurrency, formatGroupDate, formatTime } from "@/lib/format";
import type { Transaction, TransactionListResponse } from "@/types";

export default function TransactionsPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [data, setData] = useState<TransactionListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getTransactions(month, year);
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  function prevMonth() {
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else setMonth((m) => m - 1);
  }

  function nextMonth() {
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else setMonth((m) => m + 1);
  }

  const grouped = useMemo(() => {
    if (!data) return [] as { date: string; items: Transaction[] }[];
    const map = new Map<string, Transaction[]>();
    for (const tx of data.transactions) {
      const list = map.get(tx.date) ?? [];
      list.push(tx);
      map.set(tx.date, list);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([date, items]) => ({ date, items }));
  }, [data]);

  return (
    <div className="mx-auto max-w-md px-4 pt-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold">Transactions</h1>
        <button
          onClick={() => supabase.auth.signOut()}
          className="rounded-full p-2 text-zinc-400 transition hover:bg-zinc-900 hover:text-zinc-200"
          aria-label="Sign out"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>

      <div className="mb-4 flex items-center justify-between rounded-2xl border border-zinc-800 bg-[#171717] px-3 py-2">
        <button
          onClick={prevMonth}
          className="flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-zinc-800"
          aria-label="Previous month"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="text-base font-medium">
          {MONTHS[month - 1]} {year}
        </div>
        <button
          onClick={nextMonth}
          className="flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-zinc-800"
          aria-label="Next month"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <SummaryBar
        income={data?.total_income ?? 0}
        expense={data?.total_expense ?? 0}
        net={data?.net ?? 0}
      />

      {error && (
        <p className="mb-4 rounded-lg bg-[#ef4444]/10 px-3 py-2 text-sm text-[#ef4444]">
          {error}
        </p>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-700 border-t-zinc-200" />
        </div>
      ) : grouped.length === 0 ? (
        <div className="py-16 text-center text-sm text-zinc-500">
          No transactions this month.
        </div>
      ) : (
        <div className="flex flex-col gap-5 pb-4">
          {grouped.map(({ date, items }) => (
            <section key={date}>
              <div className="mb-2 px-1 text-xs font-medium uppercase tracking-wide text-zinc-500">
                {formatGroupDate(date)}
              </div>
              <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-[#171717]">
                {items.map((tx, idx) => (
                  <div key={tx.id}>
                    <TransactionRow tx={tx} />
                    {idx < items.length - 1 && (
                      <div className="mx-4 h-px bg-zinc-800" />
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function SummaryBar({
  income,
  expense,
  net,
}: {
  income: number;
  expense: number;
  net: number;
}) {
  return (
    <div className="mb-5 grid grid-cols-3 gap-2">
      <Stat label="Income" value={formatCurrency(income)} color="#22c55e" />
      <Stat label="Expense" value={formatCurrency(expense)} color="#ef4444" />
      <Stat
        label="Net"
        value={formatCurrency(net)}
        color={net >= 0 ? "#22c55e" : "#ef4444"}
      />
    </div>
  );
}

function Stat({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-[#171717] px-3 py-3">
      <div className="text-[11px] uppercase tracking-wide text-zinc-500">
        {label}
      </div>
      <div className="mt-1 text-sm font-semibold" style={{ color }}>
        {value}
      </div>
    </div>
  );
}

function TransactionRow({ tx }: { tx: Transaction }) {
  const isIncome = tx.transaction_type === "income";
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-800 text-zinc-200">
        <CategoryIcon category={tx.category} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">
          {tx.category?.name ?? "Uncategorized"}
        </div>
        {tx.note && (
          <div className="truncate text-xs text-zinc-500">{tx.note}</div>
        )}
      </div>
      <div className="text-right">
        <div
          className="text-sm font-semibold"
          style={{ color: isIncome ? "#22c55e" : "#ef4444" }}
        >
          {isIncome ? "+" : "-"}
          {formatCurrency(tx.amount).replace("-", "")}
        </div>
        {tx.time && (
          <div className="text-xs text-zinc-500">{formatTime(tx.time)}</div>
        )}
      </div>
    </div>
  );
}
