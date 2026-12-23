export default function CarsLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-5 py-10 sm:px-8 sm:py-12">
      <div className="space-y-3">
        <div className="shimmer-skeleton h-4 w-36 rounded-md" />
        <div className="shimmer-skeleton h-9 w-72 rounded-xl" />
        <div className="shimmer-skeleton h-4 w-96 max-w-full rounded-md" />
      </div>

      <div className="flex gap-2 border-b border-border-warm pb-5">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="shimmer-skeleton h-9 w-24 rounded-full" />
        ))}
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="overflow-hidden rounded-2xl border border-border-warm bg-surface"
          >
            <div className="shimmer-skeleton aspect-[16/10] w-full" />
            <div className="space-y-3 p-5">
              <div className="shimmer-skeleton h-3 w-24 rounded" />
              <div className="shimmer-skeleton h-5 w-44 rounded" />
              <div className="shimmer-skeleton h-4 w-full rounded" />
              <div className="flex items-center justify-between border-t border-border-warm pt-4">
                <div className="shimmer-skeleton h-7 w-24 rounded" />
                <div className="shimmer-skeleton h-9 w-24 rounded-xl" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
