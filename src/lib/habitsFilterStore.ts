"use client";

// The Habits & Chores People filter, remembered per login per device (mission
// 111): a UI convenience, not data about the family, so localStorage with no
// round trip. Same shape as calendarFilterStore.ts (read its comments for the
// why), plus a try/catch around every storage call: a browser that blocks
// storage must never break a tap.

import { useCallback, useSyncExternalStore } from "react";

const FILTER_CHANGED = "marshee:habits-filter-changed";
const NOTHING_HIDDEN: string[] = [];

/** The ONLY place the storage key is built. */
export function habitsFilterKey(viewerId: string | null): string {
  return `marshee:habits-filter:${viewerId ?? "device"}`;
}

/** Whatever localStorage holds, turned into the hidden ids; anything malformed is none. Never throws. */
export function parseStoredHiddenPeople(raw: string | null): string[] {
  if (raw === null) return NOTHING_HIDDEN;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return NOTHING_HIDDEN;
    const list = (parsed as Record<string, unknown>).hiddenPeople;
    if (!Array.isArray(list) || !list.every((item) => typeof item === "string")) return NOTHING_HIDDEN;
    return [...new Set(list as string[])];
  } catch {
    return NOTHING_HIDDEN;
  }
}

// getSnapshot must return the SAME array while nothing changed, or React
// loops; parsing makes a new array each call, so cache by the raw string, per key.
const cache = new Map<string, { raw: string | null; hidden: string[] }>();

function readHidden(viewerId: string | null): string[] {
  if (typeof window === "undefined") return NOTHING_HIDDEN;
  const key = habitsFilterKey(viewerId);
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    return NOTHING_HIDDEN;
  }
  const cached = cache.get(key);
  if (cached && cached.raw === raw) return cached.hidden;
  const hidden = parseStoredHiddenPeople(raw);
  cache.set(key, { raw, hidden });
  return hidden;
}

function writeHidden(viewerId: string | null, hidden: string[]): void {
  if (typeof window === "undefined") return;
  const key = habitsFilterKey(viewerId);
  try {
    if (hidden.length === 0) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify({ hiddenPeople: hidden }));
  } catch {
    return;
  }
  window.dispatchEvent(new Event(FILTER_CHANGED));
}

function subscribe(callback: () => void) {
  window.addEventListener(FILTER_CHANGED, callback);
  return () => window.removeEventListener(FILTER_CHANGED, callback);
}

/** The hidden people for this login on this device, and its setter. The server render is nobody hidden. */
export function useHabitsHiddenPeople(viewerId: string | null): [string[], (next: string[]) => void] {
  const hidden = useSyncExternalStore(
    subscribe,
    () => readHidden(viewerId),
    () => NOTHING_HIDDEN,
  );
  const setHidden = useCallback((next: string[]) => writeHidden(viewerId, next), [viewerId]);
  return [hidden, setHidden];
}
