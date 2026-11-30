import { SkeletonBlock } from "@/components/Skeleton";
import { ListsSplit } from "@/components/ListsSplit";

export default function Loading() {
  return (
    <ListsSplit
      loading
      phone="right"
      left={
        <>
          <SkeletonBlock className="mb-4 h-9 w-24" />
          <SkeletonBlock className="h-52 w-full rounded-2xl" />
        </>
      }
      right={
        <>
          <SkeletonBlock className="mb-3 h-9 w-56" />
          <SkeletonBlock className="h-52 w-full rounded-2xl" />
        </>
      }
    />
  );
}
