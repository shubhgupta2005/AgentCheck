/** Placeholder cards shown while a page's data loads. */
export function CardSkeleton({ count = 4 }: { count?: number }) {
  return (
    <ul className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="animate-pulse rounded-xl border border-border bg-surface p-4">
          <div className="flex gap-3">
            <div className="h-9 w-9 rounded-lg bg-surface-2" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-1/3 rounded bg-surface-2" />
              <div className="h-4 w-2/3 rounded bg-surface-2" />
              <div className="h-3 w-1/2 rounded bg-surface-2" />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
