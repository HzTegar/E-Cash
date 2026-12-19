export function PageHeading({ title, note }: { title: string; note: string }) {
  return (
    <div className="mb-5 text-center">
      <h1 className="text-xl font-semibold tracking-tight text-ink">{title}</h1>
      <p className="mt-1 text-xs text-muted">{note}</p>
    </div>
  );
}

export function ErrorNotice({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-expense/30 bg-expense-soft p-4 text-sm text-expense">
      <p className="font-medium">Data tidak dapat dimuat.</p>
      <p className="mt-1 text-xs">{message}</p>
    </div>
  );
}

export function ActionNotice({
  message,
  tone = "success",
}: {
  message: string;
  tone?: "success" | "error";
}) {
  const success = tone === "success";
  return (
    <div
      className={`mb-4 rounded-xl border px-4 py-3 text-sm ${
        success
          ? "border-income/30 bg-income-soft text-income"
          : "border-expense/30 bg-expense-soft text-expense"
      }`}
    >
      <span className="font-medium">{message}</span>
    </div>
  );
}

function Bar({ className = "" }: { className?: string }) {
  return <div className={`rounded-lg bg-line-soft ${className}`} />;
}

export function MonthNavSkeleton() {
  return <Bar className="mb-4 h-14 bg-surface" />;
}

export function HistorySkeleton() {
  return (
    <div aria-hidden="true" className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Bar className="h-24 bg-surface" />
        <Bar className="h-24 bg-surface" />
        <Bar className="col-span-2 h-24 bg-surface sm:col-span-1" />
      </div>
      <Bar className="h-8 w-40" />
      {[0, 1, 2, 3].map((index) => (
        <div key={index} className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3">
          <Bar className="h-11 w-11 shrink-0" />
          <div className="flex-1 space-y-2">
            <Bar className="h-3 w-24" />
            <Bar className="h-2.5 w-36" />
          </div>
          <Bar className="h-3 w-20" />
        </div>
      ))}
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-4">
      <Bar className="h-64 bg-surface" />
      <Bar className="h-40 bg-surface" />
    </div>
  );
}

export function FormSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-4">
      <Bar className="h-11 bg-surface" />
      <Bar className="h-20 bg-surface" />
      <Bar className="h-44 bg-surface" />
      <Bar className="h-12 bg-surface" />
    </div>
  );
}
