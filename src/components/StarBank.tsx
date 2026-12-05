"use client";

import { useEffect, useRef } from "react";
import { Star } from "lucide-react";
import { starCountText } from "@/lib/rewardVocabulary";
import { useCountUp } from "@/lib/useCountUp";
import { BUMP_MS, bumpKeyframes, landsAfterMs } from "@/lib/rewards/starMotion";
import { useStarBump, useStarLanding } from "./StarFlightLayer";

/**
 * A person's star bank: the filled gold star and the total, shown as is (a
 * take-back can dip it below zero). `data-star-bank` is how a star flight finds
 * where to land; the number climbs after the stars arrive, but the label
 * always says the real total. A Big person's bank also bumps (1 to 1.35 and
 * back) as their stars land (mission 122); the layer never sets a bump under
 * Reduce Motion.
 */
export function StarBank({ userId, stars, className = "" }: { userId: string; stars: number; className?: string }) {
  const shown = useCountUp(stars, useStarLanding(userId));
  const ref = useRef<HTMLSpanElement>(null);
  const bump = useStarBump(userId);
  useEffect(() => {
    if (bump === null || typeof ref.current?.animate !== "function") return;
    // Starts when the stars land, the same moment the count-up does.
    const animation = ref.current.animate(bumpKeyframes(), { duration: BUMP_MS, delay: landsAfterMs(0), easing: "ease-in-out" });
    return () => animation.cancel();
  }, [bump]);
  return (
    <span ref={ref} data-star-bank={userId} role="img" aria-label={starCountText(stars)} className={`inline-flex shrink-0 items-center gap-1 text-lg font-bold tabular-nums text-fg ${className}`}>
      <Star aria-hidden="true" size={20} fill="currentColor" className="text-star" />
      {shown}
    </span>
  );
}
