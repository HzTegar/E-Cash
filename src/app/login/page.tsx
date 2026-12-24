import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import LoginForm from "@/components/login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-[70svh] w-full max-w-md items-center justify-center py-6">
      <div className="w-full">
        <div className="mb-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-strong">
            E-Cash
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">Masuk ke akunmu</h1>
          <p className="mt-2 text-sm text-muted">
            Catatan keuanganmu tersimpan aman dan hanya bisa diakses olehmu.
          </p>
        </div>
        <Suspense fallback={<div className="h-64 rounded-2xl border border-line bg-surface" />}>
          <LoginGate />
        </Suspense>
      </div>
    </main>
  );
}

async function LoginGate() {
  const user = await getCurrentUser();
  if (user) redirect("/riwayat");
  return <LoginForm />;
}
