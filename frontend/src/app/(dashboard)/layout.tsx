"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Plus, Receipt, Users } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active) return;
      if (!session) {
        router.replace("/login");
        return;
      }
      setReady(true);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) router.replace("/login");
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [router]);

  if (!ready) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-700 border-t-zinc-200" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex-1 pb-24">{children}</main>
      <BottomNav pathname={pathname} />
    </div>
  );
}

function BottomNav({ pathname }: { pathname: string }) {
  const isActive = (prefix: string) => pathname.startsWith(prefix);
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-800 bg-[#0a0a0a]/95 backdrop-blur">
      <div className="mx-auto flex max-w-md items-center justify-around px-4 py-3">
        <NavTab
          href="/transactions"
          label="Transactions"
          active={isActive("/transactions")}
          icon={<Receipt className="h-5 w-5" />}
        />

        <Link
          href="/add"
          aria-label="Add transaction"
          className="-mt-8 flex h-14 w-14 items-center justify-center rounded-full bg-[#3b82f6] text-white shadow-lg shadow-[#3b82f6]/30 transition active:scale-95"
        >
          <Plus className="h-6 w-6" />
        </Link>

        <NavTab
          href="/people"
          label="People"
          active={isActive("/people")}
          icon={<Users className="h-5 w-5" />}
        />
      </div>
    </nav>
  );
}

function NavTab({
  href,
  label,
  active,
  icon,
}: {
  href: string;
  label: string;
  active: boolean;
  icon: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`flex min-w-[72px] flex-col items-center gap-1 text-xs transition ${
        active ? "text-white" : "text-zinc-500"
      }`}
    >
      {icon}
      <span className="font-medium">{label}</span>
    </Link>
  );
}
