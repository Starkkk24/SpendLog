"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronDown, ChevronUp } from "lucide-react";
import {
  createTransaction,
  getCategories,
  getCounterparties,
} from "@/lib/api";
import { CategoryIcon } from "@/lib/category-icon";
import type {
  Category,
  Counterparty,
  CreateTransactionPayload,
  SplitType,
  TransactionType,
} from "@/types";

function todayISO() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function nowHM() {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export default function AddPage() {
  const router = useRouter();

  const [amount, setAmount] = useState("");
  const [type, setType] = useState<TransactionType>("expense");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState(nowHM());
  const [note, setNote] = useState("");

  const [splitOpen, setSplitOpen] = useState(false);
  const [selectedCpId, setSelectedCpId] = useState<number | "new" | "">("");
  const [newCpName, setNewCpName] = useState("");
  const [splitAmount, setSplitAmount] = useState("");
  const [splitType, setSplitType] = useState<SplitType>("lend");

  const [categories, setCategories] = useState<Category[]>([]);
  const [people, setPeople] = useState<Counterparty[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [cats, cps] = await Promise.all([
          getCategories(),
          getCounterparties(),
        ]);
        setCategories(cats);
        setPeople(cps.counterparties);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load");
      }
    })();
  }, []);

  const amountNum = useMemo(() => Number(amount), [amount]);
  const splitAmountNum = useMemo(() => Number(splitAmount), [splitAmount]);
  const canSubmit =
    !Number.isNaN(amountNum) && amountNum > 0 && Boolean(date) && !submitting;

  const counterpartyTarget =
    selectedCpId === "new"
      ? newCpName.trim()
      : selectedCpId
        ? people.find((p) => p.id === selectedCpId)?.name ?? "them"
        : "them";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!canSubmit) return;

    const payload: CreateTransactionPayload = {
      amount: amountNum,
      transaction_type: type,
      category_id: categoryId,
      note: note.trim() || null,
      date,
      time: time || null,
    };

    if (splitOpen) {
      if (!splitAmount || Number.isNaN(splitAmountNum) || splitAmountNum <= 0) {
        setError("Enter a valid split amount");
        return;
      }
      if (selectedCpId === "new") {
        if (!newCpName.trim()) {
          setError("Enter a name for the new person");
          return;
        }
        payload.split = {
          counterparty_name: newCpName.trim(),
          amount: splitAmountNum,
          split_type: splitType,
        };
      } else if (typeof selectedCpId === "number") {
        payload.split = {
          counterparty_id: selectedCpId,
          amount: splitAmountNum,
          split_type: splitType,
        };
      } else {
        setError("Select a person to split with");
        return;
      }
    }

    setSubmitting(true);
    try {
      await createTransaction(payload);
      router.replace("/transactions");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSubmitting(false);
    }
  }

  function appendDigit(d: string) {
    setAmount((prev) => {
      if (d === "." && prev.includes(".")) return prev;
      if (prev === "0" && d !== ".") return d;
      // Limit to 2 decimals
      if (prev.includes(".")) {
        const [, dec = ""] = prev.split(".");
        if (dec.length >= 2 && d !== "<") return prev;
      }
      return prev + d;
    });
  }

  function backspace() {
    setAmount((prev) => prev.slice(0, -1));
  }

  return (
    <div className="mx-auto max-w-md px-4 pt-6">
      <div className="mb-4 flex items-center gap-2">
        <button
          onClick={() => router.back()}
          className="flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-zinc-900"
          aria-label="Back"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-semibold">Add transaction</h1>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="rounded-2xl border border-zinc-800 bg-[#171717] p-5 text-center">
          <div className="text-[11px] uppercase tracking-wide text-zinc-500">
            Amount
          </div>
          <div
            className="mt-1 text-5xl font-bold tabular-nums"
            style={{ color: type === "income" ? "#22c55e" : "#ef4444" }}
          >
            ${amount || "0"}
          </div>

          <div className="mt-4 inline-flex rounded-full border border-zinc-800 bg-[#0a0a0a] p-1">
            <button
              type="button"
              onClick={() => setType("expense")}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                type === "expense"
                  ? "bg-[#ef4444] text-white"
                  : "text-zinc-400"
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => setType("income")}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                type === "income"
                  ? "bg-[#22c55e] text-white"
                  : "text-zinc-400"
              }`}
            >
              Income
            </button>
          </div>
        </div>

        <Numpad onDigit={appendDigit} onBackspace={backspace} />

        <section>
          <div className="mb-2 px-1 text-xs font-medium uppercase tracking-wide text-zinc-500">
            Category
          </div>
          <div className="grid grid-cols-4 gap-2">
            {categories.map((c) => {
              const active = c.id === categoryId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() =>
                    setCategoryId(active ? null : c.id)
                  }
                  className={`flex flex-col items-center gap-1 rounded-2xl border p-3 transition ${
                    active
                      ? "border-[#3b82f6] bg-[#3b82f6]/10"
                      : "border-zinc-800 bg-[#171717]"
                  }`}
                >
                  <CategoryIcon category={c} className="h-5 w-5" />
                  <span className="line-clamp-1 text-[11px] text-zinc-300">
                    {c.name}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-xs text-zinc-500">
            Date
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-xl border border-zinc-800 bg-[#171717] px-3 py-2.5 text-sm text-white outline-none focus:border-[#3b82f6]"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-zinc-500">
            Time
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="rounded-xl border border-zinc-800 bg-[#171717] px-3 py-2.5 text-sm text-white outline-none focus:border-[#3b82f6]"
            />
          </label>
        </section>

        <label className="flex flex-col gap-1 text-xs text-zinc-500">
          Note
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional"
            className="rounded-xl border border-zinc-800 bg-[#171717] px-3 py-2.5 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-[#3b82f6]"
          />
        </label>

        <section className="rounded-2xl border border-zinc-800 bg-[#171717]">
          <button
            type="button"
            onClick={() => setSplitOpen((v) => !v)}
            className="flex w-full items-center justify-between px-4 py-3 text-sm font-medium"
          >
            <span>Split with</span>
            {splitOpen ? (
              <ChevronUp className="h-4 w-4 text-zinc-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-zinc-400" />
            )}
          </button>

          {splitOpen && (
            <div className="flex flex-col gap-3 border-t border-zinc-800 p-4">
              <select
                value={String(selectedCpId)}
                onChange={(e) => {
                  const v = e.target.value;
                  setSelectedCpId(
                    v === "" ? "" : v === "new" ? "new" : Number(v),
                  );
                }}
                className="rounded-xl border border-zinc-800 bg-[#0a0a0a] px-3 py-2.5 text-sm text-white outline-none focus:border-[#3b82f6]"
              >
                <option value="">Select person…</option>
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
                <option value="new">+ New person</option>
              </select>

              {selectedCpId === "new" && (
                <input
                  type="text"
                  value={newCpName}
                  onChange={(e) => setNewCpName(e.target.value)}
                  placeholder="Name"
                  className="rounded-xl border border-zinc-800 bg-[#0a0a0a] px-3 py-2.5 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-[#3b82f6]"
                />
              )}

              <input
                type="number"
                step="0.01"
                min="0"
                value={splitAmount}
                onChange={(e) => setSplitAmount(e.target.value)}
                placeholder="Split amount"
                className="rounded-xl border border-zinc-800 bg-[#0a0a0a] px-3 py-2.5 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-[#3b82f6]"
              />

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSplitType("lend")}
                  className={`rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                    splitType === "lend"
                      ? "border-[#22c55e] bg-[#22c55e]/10 text-[#22c55e]"
                      : "border-zinc-800 bg-[#0a0a0a] text-zinc-400"
                  }`}
                >
                  <div className="font-semibold">Take later from</div>
                  <div className="truncate">{counterpartyTarget}</div>
                </button>
                <button
                  type="button"
                  onClick={() => setSplitType("borrow")}
                  className={`rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                    splitType === "borrow"
                      ? "border-[#ef4444] bg-[#ef4444]/10 text-[#ef4444]"
                      : "border-zinc-800 bg-[#0a0a0a] text-zinc-400"
                  }`}
                >
                  <div className="font-semibold">Pay later to</div>
                  <div className="truncate">{counterpartyTarget}</div>
                </button>
              </div>
            </div>
          )}
        </section>

        {error && (
          <p className="rounded-lg bg-[#ef4444]/10 px-3 py-2 text-sm text-[#ef4444]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={!canSubmit}
          className="mt-2 rounded-xl bg-[#3b82f6] px-4 py-3 text-base font-semibold text-white transition active:scale-[0.99] disabled:opacity-60"
        >
          {submitting ? "Saving…" : "Save transaction"}
        </button>
      </form>
    </div>
  );
}

function Numpad({
  onDigit,
  onBackspace,
}: {
  onDigit: (d: string) => void;
  onBackspace: () => void;
}) {
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "<"];
  return (
    <div className="grid grid-cols-3 gap-2">
      {keys.map((k) =>
        k === "<" ? (
          <button
            key={k}
            type="button"
            onClick={onBackspace}
            className="rounded-2xl border border-zinc-800 bg-[#171717] py-3 text-base font-medium transition active:bg-zinc-800"
            aria-label="Backspace"
          >
            ⌫
          </button>
        ) : (
          <button
            key={k}
            type="button"
            onClick={() => onDigit(k)}
            className="rounded-2xl border border-zinc-800 bg-[#171717] py-3 text-base font-medium transition active:bg-zinc-800"
          >
            {k}
          </button>
        ),
      )}
    </div>
  );
}
