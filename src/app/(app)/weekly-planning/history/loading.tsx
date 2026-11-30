import { SkeletonBlock, SkeletonHeader, SkeletonList } from "@/components/Skeleton";

// Shaped like the page: heading, then the week rows.
export default function Loading() {
  return (
    <div className="py-2" data-page-width="wide" role="status" aria-label="Loading">
      <SkeletonBlock className="mb-3 h-5 w-32" />
      <SkeletonHeader />
      <SkeletonList rows={5} />
    </div>
  );
}
