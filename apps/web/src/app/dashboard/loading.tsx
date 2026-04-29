export default function DashboardLoading() {
  return (
    <div className="h-full w-full overflow-auto bg-gradient-to-br from-violet-50 via-purple-50 to-fuchsia-50 p-4 md:p-6">
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-purple-200/70" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-32 animate-pulse rounded-2xl border border-purple-100 bg-white/70 shadow-sm"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
