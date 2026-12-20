export default function CarsLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="shimmer-skeleton mb-8 h-36 rounded-3xl border border-border-warm" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="shimmer-skeleton h-[23rem] rounded-3xl border border-border-warm"
          />
        ))}
      </div>
    </div>
  );
}
