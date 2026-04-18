"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getCounterparties } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import type { CounterpartyListResponse } from "@/types";

export default function PeoplePage() {
  const [data, setData] = useState<CounterpartyListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await getCounterparties();
        if (active) setData(res);
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Failed to load");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const net = data ? data.net_lending : 0;

  return (
    <div className="mx-auto max-w-md px-4 pt-6">
      <h1 className="mb-4 text-lg font-semibold">People</h1>

      <div className="mb-5 rounded-2xl border border-zinc-800 bg-[#171717] p-4">
        <div className="text-[11px] uppercase tracking-wide text-zinc-500">
          Net balance
        </div>
        <div
          className="mt-1 text-2xl font-semibold"
          style={{ color: net >= 0 ? "#22c55e" : "#ef4444" }}
        >
          {formatCurrency(net)}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div>
            <div className="text-[11px] uppercase tracking-wide text-zinc-500">
              Lent
            </div>
            <div className="mt-0.5 font-semibold text-[#22c55e]">
              {formatCurrency(data?.total_lent ?? 0)}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wide text-zinc-500">
              Borrowed
            </div>
            <div className="mt-0.5 font-semibold text-[#ef4444]">
              {formatCurrency(data?.total_borrowed ?? 0)}
            </div>
          </div>
        </div>
      </div>

      {error && (
        <p className="mb-4 rounded-lg bg-[#ef4444]/10 px-3 py-2 text-sm text-[#ef4444]">
          {error}
        </p>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-700 border-t-zinc-200" />
        </div>
      ) : !data || data.counterparties.length === 0 ? (
        <div className="py-16 text-center text-sm text-zinc-500">
          No people yet.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-[#171717]">
          {data.counterparties.map((cp, idx) => {
            const balance = cp.net_balance;
            const color = balance > 0 ? "#22c55e" : balance < 0 ? "#ef4444" : "#a1a1aa";
            const subtitle =
              balance > 0
                ? "owes you"
                : balance < 0
                  ? "you owe"
                  : "settled";
            return (
              <div key={cp.id}>
                <Link
                  href={`/people/${cp.id}`}
                  className="flex items-center gap-3 px-4 py-3 transition hover:bg-zinc-900"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-sm font-semibold uppercase">
                    {cp.name.slice(0, 1)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{cp.name}</div>
                    <div className="text-xs text-zinc-500">{subtitle}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold" style={{ color }}>
                      {formatCurrency(Math.abs(balance))}
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-zinc-600" />
                </Link>
                {idx < data.counterparties.length - 1 && (
                  <div className="mx-4 h-px bg-zinc-800" />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
