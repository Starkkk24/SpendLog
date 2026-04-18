"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { getCounterpartyDetail, settleSplit } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import type { Counterparty, Split } from "@/types";

export default function PersonDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const cpId = Number(id);

  const [data, setData] = useState<Counterparty | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [settlingId, setSettlingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getCounterpartyDetail(cpId);
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [cpId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function handleSettle(splitId: number) {
    setSettlingId(splitId);
    try {
      await settleSplit(splitId);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to settle");
    } finally {
      setSettlingId(null);
    }
  }

  const net = data?.net_balance ?? 0;

  return (
    <div className="mx-auto max-w-md px-4 pt-6">
      <div className="mb-4 flex items-center gap-2">
        <Link
          href="/people"
          className="flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-zinc-900"
          aria-label="Back"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-lg font-semibold">{data?.name ?? "…"}</h1>
      </div>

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
      ) : !data?.splits || data.splits.length === 0 ? (
        <div className="py-16 text-center text-sm text-zinc-500">
          No splits with this person yet.
        </div>
      ) : (
        <div className="flex flex-col gap-2 pb-4">
          {data.splits.map((s) => (
            <SplitRow
              key={s.id}
              split={s}
              onSettle={() => handleSettle(s.id)}
              settling={settlingId === s.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function SplitRow({
  split,
  onSettle,
  settling,
}: {
  split: Split;
  onSettle: () => void;
  settling: boolean;
}) {
  const isLend = split.split_type === "lend";
  const dateLabel = split.created_at
    ? new Date(split.created_at).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "";

  return (
    <div className="rounded-2xl border border-zinc-800 bg-[#171717] p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className="rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
            style={{
              backgroundColor: isLend ? "#22c55e22" : "#ef444422",
              color: isLend ? "#22c55e" : "#ef4444",
            }}
          >
            {isLend ? "Lent" : "Borrowed"}
          </span>
          {split.settled && (
            <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
              Settled
            </span>
          )}
        </div>
        <div
          className="text-base font-semibold"
          style={{ color: isLend ? "#22c55e" : "#ef4444" }}
        >
          {formatCurrency(split.amount)}
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
        <span>{dateLabel}</span>
        {!split.settled && (
          <button
            onClick={onSettle}
            disabled={settling}
            className="flex items-center gap-1 rounded-lg bg-[#3b82f6] px-3 py-1.5 text-xs font-semibold text-white transition active:scale-95 disabled:opacity-60"
          >
            <Check className="h-3.5 w-3.5" />
            {settling ? "Settling…" : "Settle"}
          </button>
        )}
      </div>
    </div>
  );
}
