"use client";

import { useEffect, useRef } from "react";
import { Star } from "lucide-react";
import { greatJobLine } from "@/lib/habits/habitLook";
import { BIG_CELEBRATION_MS, CONFETTI_Z_INDEX } from "@/lib/rewards/starMotion";

// The Big celebration (mission 122): one card with confetti, a big gold star,
// "+N" and "Great job, Ledger!". The size follows the person whose habit was
// checked (Bryce, mission 122). Where it draws: over that person's Whole family
// column on an iPad when their column is on screen (`rect` is the column's box),
// otherwise one card in the middle of the screen (`rect` null) naming everyone
// on it. Under Reduce Motion it is the same card, still: no confetti, no spin,
// no rise, no fade, and StarFlightLayer removes it after BIG_CELEBRATION_MS.
// Reduce Motion always wins. It never takes taps. The timing and the removal
// live in StarFlightLayer; the keyframes live in globals.css (rem sizes, so
// Text size grows them).

export type BigOverlay = {
  key: number;
  /** Everyone the card is for, so a new Big for any of them replaces it. */
  people: string[];
  names: string[];
  /** The stars to show as "+N"; 0 (a 0-star check) leaves the star and the number out. */
  amount: number;
  /** The column's visible box in viewport pixels, or null for the centred card. */
  rect: { left: number; top: number; width: number; height: number } | null;
  /** Where the confetti starts, in viewport pixels. */
  origin: { x: number; y: number };
};

export function BigCelebration({ overlay, reduced }: { overlay: BigOverlay; reduced: boolean }) {
  const { amount, names, rect, origin } = overlay;
  const fired = useRef(false);

  useEffect(() => {
    // A card only mounts after a tap, so `reduced` is the real value by then; the library's own switch is the second guard.
    if (fired.current || reduced) return;
    fired.current = true; // Strict Mode runs effects twice in development: one burst per play.
    import("canvas-confetti")
      .then(({ default: confetti }) => {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { x: origin.x / window.innerWidth, y: origin.y / window.innerHeight },
          shapes: ["square", "circle", "star"],
          zIndex: CONFETTI_Z_INDEX,
          disableForReducedMotion: true,
        });
      })
      .catch(() => {
        // The celebration is a bonus: a failed download is not worth a message.
      });
    // Once per play: the layer gives every play a new key.
  }, [reduced, origin]);

  const place = { ...(rect ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : {}), animationDuration: `${BIG_CELEBRATION_MS}ms` };
  const box = rect ? "" : "left-1/2 top-1/2 aspect-square w-[min(90vw,24rem)] -translate-x-1/2 -translate-y-1/2";
  return (
    <div style={place} className={`big-cel pointer-events-none fixed z-[70] flex flex-col items-center justify-center gap-1 overflow-hidden rounded-3xl px-3 text-center ${box} ${reduced ? "big-cel-still" : ""}`}>
      {amount > 0 && (
        <>
          <div data-text-size-reset className="big-cel-star">
            <Star aria-hidden="true" fill="currentColor" className="h-36 w-36 text-star drop-shadow-lg" />
          </div>
          <p aria-hidden="true" className="big-cel-gain text-6xl font-extrabold leading-none text-fg">
            +{amount}
          </p>
        </>
      )}
      <p role="status" className="big-cel-words text-balance rounded-2xl bg-bg/85 px-3 py-1 text-2xl font-bold text-fg">
        {greatJobLine(names)}
      </p>
    </div>
  );
}
