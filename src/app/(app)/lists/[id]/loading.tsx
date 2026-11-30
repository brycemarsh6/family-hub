import { SkeletonBlock } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="py-2" role="status" aria-label="Loading">
      <SkeletonBlock className="mb-3 h-11 w-20" />
      <SkeletonBlock className="mb-3 h-9 w-56" />
      <SkeletonBlock className="h-52 w-full rounded-2xl" />
    </div>
  );
}
