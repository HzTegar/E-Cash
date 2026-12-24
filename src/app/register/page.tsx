import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import RegisterForm from "@/components/register-form";

export default function RegisterPage() {
  return (
    <main className="mx-auto flex min-h-[70svh] w-full max-w-md items-center justify-center py-6">
      <div className="w-full">
        <div className="mb-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-strong">
            E-Cash
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">Buat akun baru</h1>
          <p className="mt-2 text-sm text-muted">
            Daftar gratis. Data keuanganmu terpisah dan privat untuk akunmu sendiri.
          </p>
        </div>
        <Suspense fallback={<div className="h-80 rounded-2xl border border-line bg-surface" />}>
          <RegisterGate />
        </Suspense>
      </div>
    </main>
  );
}

async function RegisterGate() {
  const user = await getCurrentUser();
  if (user) redirect("/riwayat");
  return <RegisterForm />;
}
