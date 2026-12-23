export default function CarDetailLoading() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-12">
      <div className="shimmer-skeleton mb-6 h-4 w-36 rounded" />
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-border-warm bg-surface">
            <div className="shimmer-skeleton aspect-[16/10] w-full" />
            <div className="space-y-4 p-6">
              <div className="shimmer-skeleton h-7 w-60 rounded-lg" />
              <div className="grid grid-cols-4 gap-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="shimmer-skeleton h-16 rounded-xl" />
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="lg:col-span-5">
          <div className="space-y-4 rounded-2xl border border-border-warm bg-surface p-6">
            <div className="shimmer-skeleton h-6 w-32 rounded-full" />
            <div className="shimmer-skeleton h-10 w-40 rounded-lg" />
            <div className="space-y-2.5 border-t border-border-warm pt-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="shimmer-skeleton h-4 w-full rounded" />
              ))}
            </div>
            <div className="shimmer-skeleton mt-4 h-12 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
