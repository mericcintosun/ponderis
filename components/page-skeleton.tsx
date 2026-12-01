/** Token-colored loading skeleton shared by every loading.tsx. No spinner keyframe. */
export function PageSkeleton({ blocks = 3, label = "Loading" }: { blocks?: number; label?: string }) {
  return (
    <div aria-busy="true" aria-live="polite" className="ponderis-rise space-y-6">
      <span className="sr-only">{label}</span>
      <div className="h-10 w-2/3 rounded-md bg-secondary" />
      <div className="h-4 w-1/2 rounded-md bg-secondary" />
      <div className="grid gap-4 md:grid-cols-3">
        {Array.from({ length: blocks }, (_, i) => (
          <div key={i} className="h-40 rounded-md bg-secondary" />
        ))}
      </div>
    </div>
  );
}
