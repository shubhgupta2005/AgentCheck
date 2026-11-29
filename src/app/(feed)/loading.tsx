import { CardSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <main className="mx-auto max-w-5xl px-4 pt-8 pb-12 sm:pt-12">
      <div className="mb-8 space-y-3">
        <div className="h-9 w-2/3 animate-pulse rounded bg-surface-2" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-surface-2" />
      </div>
      <CardSkeleton />
    </main>
  );
}
