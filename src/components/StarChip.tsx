import { Star } from "lucide-react";
import { starCountText } from "@/lib/rewardVocabulary";

/** A habit row's stars: the filled gold star and the value, the streak chip's shape. `size="big"` is the Big list and Tiles looks' chip (mission 119). Draws nothing below 1. */
export function StarChip({ stars, size = "normal" }: { stars?: number | null; size?: "normal" | "big" }) {
  if (!stars || stars < 1) return null;
  const big = size === "big";
  return (
    <span
      role="img"
      aria-label={starCountText(stars)}
      className={
        big
          ? "inline-flex items-center gap-0.5 rounded-full bg-star-soft px-3 py-1 text-xl font-extrabold text-fg"
          : "inline-flex items-center gap-0.5 text-sm font-semibold text-fg"
      }
    >
      <Star aria-hidden="true" size={big ? 24 : 14} fill="currentColor" className="text-star" />
      {stars}
    </span>
  );
}
