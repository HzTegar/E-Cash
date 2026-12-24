"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { loginAction } from "@/app/actions";
import { initialActionState, type ActionState } from "@/lib/action-state";
import PasswordInput from "@/components/password-input";

export default function LoginForm() {
  const [state, setState] = useState<ActionState>(initialActionState);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await loginAction(state, formData);
      setState(result);
    });
  }

  return (
    <form onSubmit={onSubmit} className="rounded-2xl border border-line bg-surface p-5 shadow-sm md:p-6">
      <div className="space-y-4">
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

        <PasswordInput
          name="password"
          label="Password"
          placeholder="Masukkan password"
          autoComplete="current-password"
        />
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
        {pending ? "Memproses..." : "Masuk"}
      </button>

      <p className="mt-4 text-center text-sm text-muted">
        Belum punya akun?{" "}
        <Link href="/register" className="font-medium text-brand-strong hover:underline">
          Daftar
        </Link>
      </p>
    </form>
  );
}
