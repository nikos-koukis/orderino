import { el } from "@/i18n/el";

/** Placeholder lines with the same height as the real rows, so nothing jumps when the data arrives. */
export function SkeletonRows({ rows }: { rows: number }) {
  return (
    <div role="status" aria-label={el.common.loading} className="divide-y border-y">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex h-20 items-center justify-between gap-6">
          <div className="h-5 w-2/5 animate-pulse rounded-sm bg-muted" />
          <div className="h-10 w-32 animate-pulse rounded-sm bg-muted" />
        </div>
      ))}
    </div>
  );
}
