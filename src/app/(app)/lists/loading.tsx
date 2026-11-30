import { SkeletonBlock, SkeletonPage } from "@/components/Skeleton";

export default function Loading() {
  return (
    <SkeletonPage>
      <SkeletonBlock className="h-5 w-24" />
      <SkeletonBlock className="mt-2 h-44 w-full rounded-2xl" />
    </SkeletonPage>
  );
}
