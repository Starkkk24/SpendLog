"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Wallet } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    const { data, error } = await supabase.auth.signUp({ email, password });
    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }
    if (data.session) {
      router.replace("/transactions");
    } else {
      setInfo("Account created. Check your email to confirm, then sign in.");
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col items-center gap-3">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#3b82f6]/15 text-[#3b82f6]">
          <Wallet className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">Create account</h1>
        <p className="text-sm text-zinc-400">Start tracking your spend</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="text-zinc-400">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-xl border border-zinc-800 bg-[#171717] px-4 py-3 text-base outline-none transition focus:border-[#3b82f6]"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm">
          <span className="text-zinc-400">Password</span>
          <input
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-xl border border-zinc-800 bg-[#171717] px-4 py-3 text-base outline-none transition focus:border-[#3b82f6]"
          />
        </label>

        {error && (
          <p className="rounded-lg bg-[#ef4444]/10 px-3 py-2 text-sm text-[#ef4444]">
            {error}
          </p>
        )}
        {info && (
          <p className="rounded-lg bg-[#22c55e]/10 px-3 py-2 text-sm text-[#22c55e]">
            {info}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 rounded-xl bg-[#3b82f6] px-4 py-3 text-base font-semibold text-white transition active:scale-[0.99] disabled:opacity-60"
        >
          {loading ? "Creating…" : "Create account"}
        </button>
      </form>

      <p className="text-center text-sm text-zinc-400">
        Already registered?{" "}
        <Link href="/login" className="font-medium text-[#3b82f6]">
          Sign in
        </Link>
      </p>
    </div>
  );
}
