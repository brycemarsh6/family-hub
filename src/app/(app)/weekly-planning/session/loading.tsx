import { SkeletonBlock } from "@/components/Skeleton";

// Shaped like the step: back link, the area sections, then the step's boxes in a readable column.
export default function Loading() {
  return (
    <div className="py-2" data-page-width="wide" role="status" aria-label="Loading">
      <SkeletonBlock className="mb-3 h-6 w-40" />
      <div className="mx-auto max-w-2xl">
        <div className="mb-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {Array.from({ length: 6 }, (_, i) => (
            <SkeletonBlock key={i} className="h-14 w-full rounded-xl" />
          ))}
        </div>
        <SkeletonBlock className="mb-3 h-8 w-2/3" />
        <SkeletonBlock className="mb-3 h-20 w-full rounded-2xl" />
        <SkeletonBlock className="mb-3 h-32 w-full rounded-2xl" />
        <SkeletonBlock className="h-32 w-full rounded-2xl" />
      </div>
    </div>
  );
}
