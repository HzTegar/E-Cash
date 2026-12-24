import { notFound } from "next/navigation";
import { Suspense } from "react";
import AddTransactionForm from "@/components/add-transaction-form";
import { ErrorNotice, FormSkeleton, PageHeading } from "@/components/states";
import { requireUser } from "@/lib/auth";
import { getCategories, getTodayInJakarta, getTransaction, type Category, type Transaction } from "@/lib/ecash";
import { parseMonth } from "@/lib/month-server";

type SearchParams = {
  edit?: string | string[];
  month?: string | string[];
};

export default function TambahPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense fallback={<TambahPageSkeleton />}>
      <FormContent searchParams={searchParams} />
    </Suspense>
  );
}

function TambahPageSkeleton() {
  return (
    <>
      <div className="hidden md:block">
        <PageHeading title="Tambahkan" note="Catat transaksi baru dalam beberapa ketukan." />
      </div>
      <FormSkeleton />
    </>
  );
}

type FormDataResult =
  | { ok: true; categories: Category[]; today: string; transaction: Transaction | null }
  | { ok: false };

function parseEditId(value: string | string[] | undefined): number | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

async function loadFormData(editId: number | null): Promise<FormDataResult> {
  try {
    const [categories, today, transaction] = await Promise.all([
      getCategories(),
      getTodayInJakarta(),
      editId ? getTransaction(editId) : Promise.resolve(null),
    ]);
    return { ok: true, categories, today, transaction };
  } catch {
    return { ok: false };
  }
}

async function FormContent({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  await requireUser();
  const editId = parseEditId(params.edit);
  const month = await parseMonth(params.month);
  const result = await loadFormData(editId);

  if (!result.ok) {
    return (
      <>
        <div className="hidden md:block">
          <PageHeading
            title={editId ? "Edit Transaksi" : "Tambahkan"}
            note={
              editId
                ? "Perbarui kategori, catatan, nominal, atau tanggal transaksi."
                : "Catat transaksi baru dalam beberapa ketukan."
            }
          />
        </div>
        <ErrorNotice message="Pastikan MySQL berjalan dan database ecash bisa diakses, lalu muat ulang halaman." />
      </>
    );
  }

  if (editId && !result.transaction) {
    notFound();
  }

  const isEdit = Boolean(result.transaction);

  return (
    <>
      <div className="hidden md:block">
        <PageHeading
          title={isEdit ? "Edit Transaksi" : "Tambahkan"}
          note={
            isEdit
              ? "Perbarui kategori, catatan, nominal, atau tanggal transaksi."
              : "Catat transaksi baru dalam beberapa ketukan."
          }
        />
      </div>
      <AddTransactionForm
        categories={result.categories}
        today={result.today}
        transaction={result.transaction ?? undefined}
        returnMonth={month || undefined}
      />
    </>
  );
}
