"use client";

// The People filters, remembered per login per device and per face on the
// Tablet. It serves Habits & Chores (mission 111, faces in 116) and To-do
// (mission 117). A UI convenience, not data about the family, so localStorage
// with no round trip. Same shape as calendarFilterStore.ts (read its comments for the
// why), plus a try/catch around every storage call: a browser that blocks
// storage must never break a tap.

import { useCallback, useSyncExternalStore } from "react";

const FILTER_CHANGED = "marshee:people-filter-changed";
const NOTHING_HIDDEN: string[] = [];

export type PeopleFilterArea = "habits" | "todo";

/** The ONLY place the storage key is built. Everyone (no face) keeps its original key. */
export function peopleFilterKey(area: PeopleFilterArea, viewerId: string | null, viewingId: string | null): string {
  const base = `marshee:${area}-filter:${viewerId ?? "device"}`;
  return viewingId === null ? base : `${base}:viewing:${viewingId}`;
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

/**
 * What storage holds, as hidden ids. Under a face, nothing saved is null (so
 * the caller applies the starting rule); under Everyone it is nobody hidden.
 */
export function readStoredHiddenPeople(raw: string | null, viewingId: string | null): string[] | null {
  if (viewingId !== null && raw === null) return null;
  return parseStoredHiddenPeople(raw);
}

/**
 * What to save, or null to remove the key. Only Everyone removes the key for an
 * empty list; under a face "nobody hidden" is written, so a face widened to
 * everyone stays widened.
 */
export function hiddenPeopleToStore(hidden: string[], viewingId: string | null): string | null {
  if (viewingId === null && hidden.length === 0) return null;
  return JSON.stringify({ hiddenPeople: hidden });
}

// getSnapshot must return the SAME array while nothing changed, or React
// loops; parsing makes a new array each call, so cache by the raw string, per key.
const cache = new Map<string, { raw: string | null; hidden: string[] | null }>();

function nothingSaved(viewingId: string | null): string[] | null {
  return viewingId === null ? NOTHING_HIDDEN : null;
}

function readHidden(area: PeopleFilterArea, viewerId: string | null, viewingId: string | null): string[] | null {
  if (typeof window === "undefined") return nothingSaved(viewingId);
  const key = peopleFilterKey(area, viewerId, viewingId);
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    return nothingSaved(viewingId);
  }
  const cached = cache.get(key);
  if (cached && cached.raw === raw) return cached.hidden;
  const hidden = readStoredHiddenPeople(raw, viewingId);
  cache.set(key, { raw, hidden });
  return hidden;
}

function writeHidden(area: PeopleFilterArea, viewerId: string | null, viewingId: string | null, hidden: string[]): void {
  if (typeof window === "undefined") return;
  const key = peopleFilterKey(area, viewerId, viewingId);
  const text = hiddenPeopleToStore(hidden, viewingId);
  try {
    if (text === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, text);
  } catch {
    return;
  }
  window.dispatchEvent(new Event(FILTER_CHANGED));
}

function subscribe(callback: () => void) {
  window.addEventListener(FILTER_CHANGED, callback);
  return () => window.removeEventListener(FILTER_CHANGED, callback);
}

/**
 * The hidden people for this login (and face) on this device, and its setter.
 * Null means nothing is saved for this face yet. The server render is null
 * under a face and nobody hidden otherwise.
 */
export function usePeopleFilter(
  area: PeopleFilterArea,
  viewerId: string | null,
  viewingId: string | null,
): [string[] | null, (next: string[]) => void] {
  const hidden = useSyncExternalStore(
    subscribe,
    () => readHidden(area, viewerId, viewingId),
    () => nothingSaved(viewingId),
  );
  const setHidden = useCallback((next: string[]) => writeHidden(area, viewerId, viewingId, next), [area, viewerId, viewingId]);
  return [hidden, setHidden];
}
