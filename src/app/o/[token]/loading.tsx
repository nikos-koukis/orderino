import { SkeletonRows } from "@/components/skeleton-rows";

export default function OrderLoading() {
  return (
    <main className="mx-auto max-w-xl px-4 pt-5">
      <div className="mb-6 h-32 w-4/5 animate-pulse rounded-sm bg-muted" />
      <SkeletonRows rows={5} />
    </main>
  );
}
