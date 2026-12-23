"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerAction } from "@/app/actions";
import { initialActionState } from "@/lib/action-state";

export default function RegisterForm() {
  const [state, action, pending] = useActionState(registerAction, initialActionState);

  return (
    <form action={action} className="rounded-2xl border border-line bg-surface p-5 shadow-sm md:p-6">
      <div className="space-y-4">
        <label className="block">
          <span className="text-xs font-medium text-muted">Nama</span>
          <input
            name="name"
            type="text"
            required
            minLength={2}
            maxLength={100}
            autoComplete="name"
            placeholder="Nama kamu"
            className="mt-2 w-full rounded-xl border border-line bg-app-bg px-3 py-2.5 text-sm text-ink outline-none placeholder:text-muted/60 focus:border-brand-strong"
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium text-muted">Email</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            placeholder="nama@email.com"
            className="mt-2 w-full rounded-xl border border-line bg-app-bg px-3 py-2.5 text-sm text-ink outline-none placeholder:text-muted/60 focus:border-brand-strong"
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium text-muted">Password</span>
          <input
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="Minimal 8 karakter"
            className="mt-2 w-full rounded-xl border border-line bg-app-bg px-3 py-2.5 text-sm text-ink outline-none placeholder:text-muted/60 focus:border-brand-strong"
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium text-muted">Konfirmasi password</span>
          <input
            name="confirmPassword"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="Ulangi password"
            className="mt-2 w-full rounded-xl border border-line bg-app-bg px-3 py-2.5 text-sm text-ink outline-none placeholder:text-muted/60 focus:border-brand-strong"
          />
        </label>
      </div>

      {state.status === "error" && (
        <p className="mt-4 rounded-lg border border-expense/30 bg-expense-soft px-3 py-2 text-sm text-expense">
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-5 w-full rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-strong disabled:cursor-not-allowed disabled:bg-line"
      >
        {pending ? "Membuat akun..." : "Daftar"}
      </button>

      <p className="mt-4 text-center text-sm text-muted">
        Sudah punya akun?{" "}
        <Link href="/login" className="font-medium text-brand-strong hover:underline">
          Masuk
        </Link>
      </p>
    </form>
  );
}
