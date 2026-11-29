import { SkeletonBlock, SkeletonHeader } from "@/components/Skeleton";

// Shaped like the page: heading, the week switch, the card, then the area cards in the same two columns.
export default function Loading() {
  return (
    <div className="py-2" data-page-width="wide" role="status" aria-label="Loading">
      <SkeletonHeader />
      <SkeletonBlock className="mb-4 h-11 w-full rounded-2xl" />
      <SkeletonBlock className="mb-4 h-32 w-full rounded-2xl" />
      <div className="@container">
        <div className="grid grid-cols-1 gap-4 @min-[48rem]:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <SkeletonBlock key={i} className="h-40 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
