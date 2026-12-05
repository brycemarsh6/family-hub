"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Star } from "lucide-react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import type { CelebrationSize } from "@/lib/habits/habitLook";
import { BIG_CELEBRATION_MS, FLIGHT_EASING, FLIGHT_MS, RING_RADIUS_REM, RING_STARS, STAGGER_MS, flightKeyframes, landingClearsAfterMs, landsAfterMs, ringOffsets, type Point } from "@/lib/rewards/starMotion";
import { celebrationPlan, centredPeople } from "@/lib/starFlights";
import { BigCelebration, type BigOverlay } from "./BigCelebration";

// The star flight (mission 80): the only place stars are animated. A paying
// check calls `fly(button, payments, checked)` before it saves; a ring of gold
// stars pops out round the button and flies into that person's star bank
// (found by `data-star-bank`), or pops in place when no bank is on screen. The
// layer never takes taps (pointer-events-none), so a second tap mid-flight
// works.
//
// The size follows the person whose habit was checked (Bryce, mission 122):
// Small is the ring above, Big adds BigCelebration (confetti, a big star, "+N",
// "Great job, Ledger!") and a bump of their star bank as the stars land, Off
// plays nothing. Big draws over that person's Whole family column on an iPad,
// else one card in the middle of the screen naming everyone on it, at z-[70]
// like the flight layer but earlier in the page, so the flying stars cross
// over it and the words stay readable (the confetti, z 65, is behind both).
// Reduce Motion always wins: no ring, no confetti, no bump, and Big shows a
// still card that goes after BIG_CELEBRATION_MS.
// Rules: docs/structure/rewards.md, "The star flight".

/**
 * `payments` is per person: positive pays (flies), negative takes back (cancels what is in the air).
 * `checked` is everyone the tap newly ticks, paid or not, so a 0-star check can still play Big.
 * `takeBack` is everyone whose Big card goes (a box unticked, or a failed check), paid or not.
 */
export type StarFlight = (from: HTMLElement | null, payments: Record<string, number>, checked?: readonly string[], takeBack?: readonly string[]) => void;

type Celebration = { enabled: boolean; sizes: Record<string, CelebrationSize> };

const CelebrationContext = createContext<Celebration>({ enabled: true, sizes: {} });
const FlightContext = createContext<StarFlight>(() => {});
const LandingContext = createContext<Record<string, number>>({});
const BumpContext = createContext<Record<string, number>>({});

/** This person's celebration: "off" when the tablet's own switch is off, else their choice ("small", today's flight, when none is known). */
export function useCelebrationSize(userId: string): CelebrationSize {
  const { enabled, sizes } = useContext(CelebrationContext);
  return enabled ? (sizes[userId] ?? "small") : "off";
}

export function useStarFlight(): StarFlight {
  return useContext(FlightContext);
}

/** When this person's count-up starts (a `performance.now()` time), or null when no stars are flying to them. */
export function useStarLanding(userId: string): number | null {
  return useContext(LandingContext)[userId] ?? null;
}

/** A new number each time a Big person's stars are on their way, or null: StarBank bumps when it changes. */
export function useStarBump(userId: string): number | null {
  return useContext(BumpContext)[userId] ?? null;
}

type FlightStar = { key: number; userId: string; from: Point; to: Point | null; offset: Point; index: number };

/** The centre of this person's star bank when one is on screen with a box (the hidden family layout has none), else null. */
function bankPoint(userId: string): Point | null {
  for (const el of document.querySelectorAll<HTMLElement>("[data-star-bank]")) {
    if (el.dataset.starBank !== userId) continue;
    const rect = el.getBoundingClientRect();
    const onScreen = rect.width > 0 && rect.height > 0 && rect.right > 0 && rect.bottom > 0 && rect.left < window.innerWidth && rect.top < window.innerHeight;
    if (onScreen) return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }
  return null;
}

/** The visible box of this person's Whole family iPad column, cut to the screen, or null when it is not showing. */
function columnRect(userId: string): BigOverlay["rect"] {
  for (const el of document.querySelectorAll<HTMLElement>('[data-family-person][data-layout="wide"]')) {
    if (el.dataset.familyPerson !== userId) continue;
    const box = el.getBoundingClientRect();
    const left = Math.max(box.left, 0);
    const top = Math.max(box.top, 0);
    const width = Math.min(box.right, window.innerWidth) - left;
    const height = Math.min(box.bottom, window.innerHeight) - top;
    if (width > 0 && height > 0) return { left, top, width, height };
  }
  return null;
}

function FlightStarView({ star, onDone }: { star: FlightStar; onDone: (key: number) => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const animation = el.animate(flightKeyframes(star.from, star.to, star.offset), { duration: FLIGHT_MS, delay: star.index * STAGGER_MS, fill: "both", easing: FLIGHT_EASING });
    animation.onfinish = () => onDone(star.key);
    return () => animation.cancel();
  }, [star, onDone]);
  return (
    <span ref={ref} style={{ left: star.from.x, top: star.from.y, opacity: 0 }} className="absolute -ml-2.5 -mt-2.5 block h-5 w-5">
      <Star aria-hidden="true" fill="currentColor" className="h-5 w-5 text-star" />
    </span>
  );
}

/**
 * `enabled` is false only when the Tablet's own switch is off (it silences
 * everyone); `sizes` and `names` are every household person's choice and name.
 */
export function StarFlightLayer({ enabled, sizes, names, children }: { enabled: boolean; sizes: Record<string, CelebrationSize>; names: Record<string, string>; children: ReactNode }) {
  const reduced = usePrefersReducedMotion();
  const [stars, setStars] = useState<FlightStar[]>([]);
  const [landings, setLandings] = useState<Record<string, number>>({});
  const [bumps, setBumps] = useState<Record<string, number>>({});
  const [overlays, setOverlays] = useState<BigOverlay[]>([]);
  const nextKey = useRef(0);
  const expiry = useRef(new Map<string, number>());
  const overlayTimers = useRef(new Map<number, number>());
  const celebration = useMemo(() => ({ enabled, sizes }), [enabled, sizes]);

  useEffect(() => {
    const timers = expiry.current;
    const overlayExpiry = overlayTimers.current;
    return () => {
      for (const timer of timers.values()) window.clearTimeout(timer);
      timers.clear();
      for (const timer of overlayExpiry.values()) window.clearTimeout(timer);
      overlayExpiry.clear();
    };
  }, []);

  /** Takes down every card that is for any of these people (a new Big restarts theirs, an uncheck removes it). */
  const dropOverlays = useCallback((people: readonly string[]) => {
    setOverlays((prev) => {
      const gone = prev.filter((overlay) => overlay.people.some((id) => people.includes(id)));
      if (gone.length === 0) return prev;
      for (const overlay of gone) {
        window.clearTimeout(overlayTimers.current.get(overlay.key));
        overlayTimers.current.delete(overlay.key);
      }
      return prev.filter((overlay) => !gone.includes(overlay));
    });
  }, []);

  const clearLanding = useCallback((userId: string) => {
    const timer = expiry.current.get(userId);
    if (timer !== undefined) window.clearTimeout(timer);
    expiry.current.delete(userId);
    setLandings((prev) => {
      if (!(userId in prev)) return prev;
      const rest = { ...prev };
      delete rest[userId];
      return rest;
    });
    setBumps((prev) => {
      if (!(userId in prev)) return prev;
      const rest = { ...prev };
      delete rest[userId];
      return rest;
    });
  }, []);

  const done = useCallback((key: number) => setStars((prev) => prev.filter((star) => star.key !== key)), []);

  const fly = useCallback<StarFlight>(
    (from, payments, checked = [], takeBack = []) => {
      // A take-back cancels what is still in the air for that person, so a ring never lands on a bank that went down.
      const cancelled = Object.entries(payments).filter(([, amount]) => amount < 0).map(([userId]) => userId);
      if (cancelled.length > 0) {
        setStars((prev) => (prev.some((star) => cancelled.includes(star.userId)) ? prev.filter((star) => !cancelled.includes(star.userId)) : prev));
        cancelled.forEach(clearLanding);
      }
      const dropped = [...cancelled, ...takeBack];
      if (dropped.length > 0) dropOverlays(dropped);
      // Each person's own size decides what they get; the tablet's own Off (`enabled`) silences everyone.
      const plan = celebrationPlan({ payments, checked, sizes, enabled });
      if (plan.fly.length === 0 && plan.big.length === 0) return;
      const bigPeople = new Set(plan.big);
      const added: FlightStar[] = [];

      // The ring: never under Reduce Motion.
      if (!reduced && from && typeof from.animate === "function" && plan.fly.length > 0) {
        const box = from.getBoundingClientRect();
        const start = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
        const rootPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        const offsets = ringOffsets(RING_STARS, RING_RADIUS_REM * rootPx);
        let poppedInPlace = false;
        for (const userId of plan.fly) {
          const to = bankPoint(userId);
          if (!to) {
            // No bank on screen (a dashboard tile): one ring pops where the tap was, however many people were paid.
            if (poppedInPlace) continue;
            poppedInPlace = true;
          }
          offsets.forEach((offset, index) => added.push({ key: nextKey.current++, userId, from: start, to, offset, index }));
          if (to) {
            const startAt = performance.now() + landsAfterMs(0);
            const old = expiry.current.get(userId);
            if (old !== undefined) window.clearTimeout(old);
            expiry.current.set(
              userId,
              window.setTimeout(() => clearLanding(userId), landingClearsAfterMs()),
            );
            setLandings((prev) => ({ ...prev, [userId]: startAt }));
            // Decision 6: a Big person's bank bumps as their stars land (Small keeps the plain count-up).
            if (bigPeople.has(userId)) setBumps((prev) => ({ ...prev, [userId]: nextKey.current++ }));
          }
        }
        if (added.length > 0) setStars((prev) => [...prev, ...added]);
      }

      // Big: each person with an iPad column showing gets a card over it; everyone else shares one in the middle of the screen.
      if (bigPeople.size > 0) {
        const cards: BigOverlay[] = [];
        const own: string[] = [];
        for (const userId of plan.big) {
          const rect = columnRect(userId);
          if (!rect) continue;
          own.push(userId);
          cards.push({ key: nextKey.current++, people: [userId], names: names[userId] ? [names[userId]] : [], amount: Math.max(payments[userId] ?? 0, 0), rect, origin: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } });
        }
        const shared = centredPeople({ payments, checked, sizes, enabled, ownOverlay: own });
        if (shared.length > 0) {
          const amount = Math.max(0, ...shared.map((userId) => payments[userId] ?? 0));
          cards.push({ key: nextKey.current++, people: shared, names: shared.flatMap((userId) => (names[userId] ? [names[userId]] : [])), amount, rect: null, origin: { x: window.innerWidth / 2, y: window.innerHeight / 2 } });
        }
        if (cards.length > 0) {
          dropOverlays(cards.flatMap((card) => card.people));
          setOverlays((prev) => [...prev, ...cards]);
          for (const card of cards) {
            overlayTimers.current.set(
              card.key,
              window.setTimeout(() => {
                overlayTimers.current.delete(card.key);
                setOverlays((prev) => prev.filter((overlay) => overlay.key !== card.key));
              }, BIG_CELEBRATION_MS),
            );
          }
        }
      }
    },
    [enabled, sizes, names, reduced, clearLanding, dropOverlays],
  );

  return (
    <CelebrationContext.Provider value={celebration}>
      <FlightContext.Provider value={fly}>
        <LandingContext.Provider value={landings}>
          <BumpContext.Provider value={bumps}>
            {children}
            {overlays.map((overlay) => (
              <BigCelebration key={overlay.key} overlay={overlay} reduced={reduced} />
            ))}
            <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
              {stars.map((star) => (
                <FlightStarView key={star.key} star={star} onDone={done} />
              ))}
            </div>
          </BumpContext.Provider>
        </LandingContext.Provider>
      </FlightContext.Provider>
    </CelebrationContext.Provider>
  );
}
