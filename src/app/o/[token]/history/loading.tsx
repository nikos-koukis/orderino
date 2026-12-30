import { SkeletonRows } from "@/components/skeleton-rows";

export default function ShopHistoryLoading() {
  return (
    <main className="mx-auto max-w-xl px-4 pt-5">
      <div className="mb-6 h-20 w-3/5 animate-pulse rounded-sm bg-muted" />
      <SkeletonRows rows={6} />
    </main>
  );
}
