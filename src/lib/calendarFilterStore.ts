"use client";

// The Calendar filter, remembered per login per device (mission 78), and per
// face on the Tablet (mission 116): a UI convenience, not data about the
// family, so localStorage with no round trip. Same shape as lastCalendarView.ts
// (read its comments for the why): a useSyncExternalStore read, plus a
// same-tab signal because the browser's "storage" event fires only for OTHER
// tabs. Like the habits store, every storage call is wrapped: a browser that
// blocks storage must never break a tap.

import { useCallback, useSyncExternalStore } from "react";
import { EMPTY_CALENDAR_FILTER, isFilterEmpty, parseStoredFilter, type CalendarFilter } from "./calendarFilter";

const FILTER_CHANGED = "marshee:calendar-filter-changed";

/** The ONLY place the storage key is built. Everyone (no face) keeps its original key. */
export function calendarFilterKey(viewerId: string | null, viewingId: string | null): string {
  const base = `marshee:calendar-filter:${viewerId ?? "device"}`;
  return viewingId === null ? base : `${base}:viewing:${viewingId}`;
}

/**
 * What storage holds, as a filter. Under a face, nothing saved is null (so the
 * caller applies the starting rule); under Everyone it is the empty filter.
 */
export function readStoredCalendarFilter(raw: string | null, viewingId: string | null): CalendarFilter | null {
  if (viewingId !== null && raw === null) return null;
  return parseStoredFilter(raw);
}

/**
 * What to save, or null to remove the key. Only Everyone removes the key for an
 * empty filter; under a face "nothing hidden" is written, so a face widened to
 * everyone stays widened instead of falling back to the starting rule.
 */
export function calendarFilterToStore(filter: CalendarFilter, viewingId: string | null): string | null {
  if (viewingId === null && isFilterEmpty(filter)) return null;
  return JSON.stringify(filter);
}

// getSnapshot must return the SAME object while nothing changed, or React
// loops; parsing makes a new object each call, so cache by the raw string, per key.
const cache = new Map<string, { raw: string | null; filter: CalendarFilter | null }>();

function nothingSaved(viewingId: string | null): CalendarFilter | null {
  return viewingId === null ? EMPTY_CALENDAR_FILTER : null;
}

function readFilter(viewerId: string | null, viewingId: string | null): CalendarFilter | null {
  if (typeof window === "undefined") return nothingSaved(viewingId);
  const key = calendarFilterKey(viewerId, viewingId);
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    return nothingSaved(viewingId);
  }
  const cached = cache.get(key);
  if (cached && cached.raw === raw) return cached.filter;
  const filter = readStoredCalendarFilter(raw, viewingId);
  cache.set(key, { raw, filter });
  return filter;
}

function writeFilter(viewerId: string | null, viewingId: string | null, filter: CalendarFilter): void {
  if (typeof window === "undefined") return;
  const key = calendarFilterKey(viewerId, viewingId);
  const text = calendarFilterToStore(filter, viewingId);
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
 * The filter for this login (and face) on this device, and its setter. Null
 * means nothing is saved for this face yet. The server render is null under a
 * face (so the first paint is already "just that person") and the empty filter
 * otherwise.
 */
export function useCalendarFilter(
  viewerId: string | null,
  viewingId: string | null,
): [CalendarFilter | null, (next: CalendarFilter) => void] {
  const filter = useSyncExternalStore(
    subscribe,
    () => readFilter(viewerId, viewingId),
    () => nothingSaved(viewingId),
  );
  const setFilter = useCallback((next: CalendarFilter) => writeFilter(viewerId, viewingId, next), [viewerId, viewingId]);
  return [filter, setFilter];
}
