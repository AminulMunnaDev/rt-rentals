export default function CarsLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8 h-36 animate-pulse rounded-3xl bg-surface-warm" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-96 animate-pulse rounded-3xl border border-border-warm bg-surface-warm/70"
          />
        ))}
      </div>
    </div>
  );
}
