import { Suspense } from "react";
import AddTransactionForm from "@/components/add-transaction-form";
import { ErrorNotice, FormSkeleton, PageHeading } from "@/components/states";
import { getCategories, getTodayInJakarta, type Category } from "@/lib/ecash";

export default function TambahPage() {
  return (
    <>
      <div className="hidden md:block">
        <PageHeading title="Tambahkan" note="Catat transaksi baru dalam beberapa ketukan." />
      </div>
      <Suspense fallback={<FormSkeleton />}>
        <FormContent />
      </Suspense>
    </>
  );
}

type FormDataResult =
  | { ok: true; categories: Category[]; today: string }
  | { ok: false };

async function loadFormData(): Promise<FormDataResult> {
  try {
    const [categories, today] = await Promise.all([
      getCategories(),
      getTodayInJakarta(),
    ]);
    return { ok: true, categories, today };
  } catch {
    return { ok: false };
  }
}

async function FormContent() {
  const result = await loadFormData();

  if (!result.ok) {
    return (
      <ErrorNotice message="Pastikan MySQL berjalan dan database ecash bisa diakses, lalu muat ulang halaman." />
    );
  }

  return <AddTransactionForm categories={result.categories} today={result.today} />;
}
