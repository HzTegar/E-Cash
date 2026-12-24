import { io } from "next/cache";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import AddCategoryForm from "@/components/add-category-form";
import { FormSkeleton } from "@/components/states";
import { getCurrentUser } from "@/lib/auth";
import { getTodayInJakarta } from "@/lib/ecash";
import { parseMonth } from "@/lib/month";
import type { TransactionType } from "@/lib/ecash";

type SearchParams = {
  type?: string | string[];
  returnTo?: string | string[];
  month?: string | string[];
};

function parseType(value: string | string[] | undefined): TransactionType {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === "INCOME" ? "INCOME" : "EXPENSE";
}

function sanitizeReturnTo(value: string | string[] | undefined, month: string): string {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw && raw.startsWith("/tambah") && !raw.startsWith("//")) {
    return raw;
  }
  return month ? `/tambah?month=${month}` : "/tambah";
}

export default function TambahKategoriPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

function Skeleton() {
  return <FormSkeleton />;
}

async function Content({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const params = await searchParams;
  await io();
  const type = parseType(params.type);
  const month = parseMonth(params.month) || (await getTodayInJakarta().catch(() => "")).slice(0, 7);
  const returnTo = sanitizeReturnTo(params.returnTo, month);

  return <AddCategoryForm initialType={type} returnTo={returnTo} />;
}
