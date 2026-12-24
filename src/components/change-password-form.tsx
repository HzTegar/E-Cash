"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { KeyRound } from "lucide-react";
import { changePasswordAction } from "@/app/actions";
import { initialActionState, type ActionState } from "@/lib/action-state";
import PasswordInput from "@/components/password-input";

export default function ChangePasswordForm() {
  const [state, setState] = useState<ActionState>(initialActionState);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await changePasswordAction(state, formData);
      setState(result);
      if (result.status === "success") formRef.current?.reset();
    });
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4">
      <PasswordInput
        name="currentPassword"
        label="Password saat ini"
        placeholder="Masukkan password saat ini"
        autoComplete="current-password"
      />
      <PasswordInput
        name="newPassword"
        label="Password baru"
        placeholder="Minimal 8 karakter"
        autoComplete="new-password"
        minLength={8}
        maxLength={72}
      />
      <PasswordInput
        name="confirmPassword"
        label="Konfirmasi password baru"
        placeholder="Ulangi password baru"
        autoComplete="new-password"
        minLength={8}
        maxLength={72}
      />

      {state.status !== "idle" && (
        <p
          className={`rounded-lg border px-3 py-2 text-sm ${
            state.status === "error"
              ? "border-expense/30 bg-expense-soft text-expense"
              : "border-income/30 bg-income-soft text-income"
          }`}
          role={state.status === "error" ? "alert" : "status"}
        >
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-strong disabled:cursor-not-allowed disabled:bg-line md:w-auto"
      >
        <KeyRound className="h-4 w-4" aria-hidden="true" />
        {pending ? "Menyimpan..." : "Simpan password baru"}
      </button>
    </form>
  );
}
