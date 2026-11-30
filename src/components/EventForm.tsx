"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createCalendarEvent, updateCalendarEvent, type CalendarEventInput } from "@/app/actions/calendar";
import { addDays, startOfDay } from "@/lib/mealPlanDates";
import { allDayInstantToLocalDay, localDayToAllDayInstant } from "@/lib/calendarDates";
import { EventDateTimeFields, parseLocalDateString } from "./EventDateTimeFields";
import { EventPeopleField } from "./EventPeopleField";
import { EventSyncToField } from "./EventSyncToField";
import type { SyncTarget } from "@/lib/linkedCalendarsRead";
import type { CalendarPersonView } from "@/lib/types";
import {
  FORM_COLUMN_CLASSES,
  FORM_EYEBROW_CLASSES,
  FORM_GRID_CLASSES,
  FORM_SAVE_WIDE_CLASSES,
} from "@/lib/gridClasses";

// A new event's default start needs the browser's real clock; only
// useToday() (day-granular) exists in src/lib/, off this contract's
// boundary. Same useSyncExternalStore shape as that hook (getServerSnapshot
// `null`) — a plain useEffect+setState trips this repo's lint rule.
function subscribeToClock(callback: () => void) {
  const interval = setInterval(callback, 30_000);
  return () => clearInterval(interval);
}
function getBrowserMinute(): number {
  const now = new Date();
  now.setSeconds(0, 0);
  return now.getTime();
}

export type EventFormDefaults = {
  id: string;
  title: string;
  allDay: boolean;
  startAt: Date;
  endAt: Date;
  location: string;
  notes: string;
  userIds: string[];
  /** Calendars this event already has a Google copy on (edit only). */
  syncCalendarIds: string[];
  showBusyOnGoogle: boolean;
  /** The Google calendar this event was pulled from (edit only), kept ticked and locked. */
  sourceCalendar?: { calendarId: string; name: string } | null;
};

/** One form for both New and Edit (the RecipeForm precedent) — calls
 * createCalendarEvent/updateCalendarEvent with a plain object, not
 * useActionState+FormData, per C1's binding contract note. `start`/`end`
 * seed once for a new event via React's "adjust state during render"
 * pattern (guarded by `start === null`), not an effect — see
 * subscribeToClock's comment above.
 *
 * Two columns from a 48rem container (left: what and when; right: who and
 * where, with the error and Save). The form is the `@container` because it
 * holds no sheet; a phone stacks the columns in the same order as before. */
export function EventForm({
  syncTargets,
  people, // full household roster, kids included — an event can be FOR a kid
  currentUserId,
  defaultValues,
  initialDateISO, // "YYYY-MM-DD" day in view when "+" was tapped, ignored
  // once editing — a string, built into a Date only here (see new/page.tsx).
  initialTitle,
  initialStartHour,
  initialUserIds,
  onSaved,
}: {
  /** Calendars the "Sync to" field may offer; empty hides the field. */
  syncTargets: SyncTarget[];
  people: CalendarPersonView[];
  currentUserId: string;
  defaultValues?: EventFormDefaults;
  initialDateISO?: string;
  /** Seeds the title of a new event (Weekly Planning's prep). */
  initialTitle?: string;
  /** A new event starts at this hour (0 to 23) on the seed day, one hour long, instead of the next whole hour. */
  initialStartHour?: number;
  /** Who a new event starts ticked for, instead of just the current user (Weekly Planning's schedule sheet). */
  initialUserIds?: string[];
  /** Called with the new event's id after a create, instead of going to /calendar. Edit still goes to /calendar. */
  onSaved?: (eventId: string) => void;
}) {
  const router = useRouter();
  const isEdit = defaultValues !== undefined;

  const [title, setTitle] = useState(defaultValues?.title ?? initialTitle ?? "");
  const [allDay, setAllDay] = useState(defaultValues?.allDay ?? false);
  const [start, setStart] = useState<Date | null>(defaultValues?.startAt ?? null);
  const [end, setEnd] = useState<Date | null>(defaultValues?.endAt ?? null);
  const [location, setLocation] = useState(defaultValues?.location ?? "");
  const [notes, setNotes] = useState(defaultValues?.notes ?? "");
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>(
    defaultValues?.userIds ?? initialUserIds ?? [currentUserId],
  );
  const [syncIds, setSyncIds] = useState<string[]>(() =>
    isEdit
      ? syncTargets.filter((t) => defaultValues.syncCalendarIds.includes(t.calendarId)).map((t) => t.calendarId)
      : syncTargets.filter((t) => t.startsTicked).map((t) => t.calendarId),
  );
  const [showBusy, setShowBusy] = useState(defaultValues?.showBusyOnGoogle ?? false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const browserMinute = useSyncExternalStore(subscribeToClock, getBrowserMinute, () => null);

  // Fires once (guarded by start === null), then never overwrites the user's own values.
  if (!isEdit && start === null && browserMinute !== null) {
    const now = new Date(browserMinute);
    const seedDay = initialDateISO ? parseLocalDateString(initialDateISO) : startOfDay(now);
    const nextHour = initialStartHour ?? (now.getMinutes() === 0 ? now.getHours() : now.getHours() + 1) % 24;
    const seededStart = new Date(seedDay.getFullYear(), seedDay.getMonth(), seedDay.getDate(), nextHour);
    setStart(seededStart);
    setEnd(new Date(seededStart.getTime() + 60 * 60 * 1000));
  }

  // Timed -> all-day: one day on the current LOCAL start day, converted to
  // the UTC-midnight instant all-day rows are stored as (calendarDates.ts's
  // allDayInstantToLocalDay/localDayToAllDayInstant — mission-13/C3). All-day
  // -> timed: `start` is CURRENTLY a UTC-midnight instant, so it's read back
  // through allDayInstantToLocalDay, never startOfDay directly, before
  // building a plain 9-10 AM default on that local day (a click handler, so
  // unlike the seed above a fixed value is fine — still reviewable before
  // Save).
  function toggleAllDay(next: boolean) {
    if (start && end) {
      if (next) {
        const localDay = startOfDay(start);
        setStart(localDayToAllDayInstant(localDay));
        setEnd(localDayToAllDayInstant(addDays(localDay, 1)));
      } else {
        const day = allDayInstantToLocalDay(start);
        const newStart = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 9);
        setStart(newStart);
        setEnd(new Date(newStart.getTime() + 3600_000));
      }
    }
    setAllDay(next);
  }

  function togglePerson(userId: string) {
    setSelectedUserIds((current) =>
      current.includes(userId) ? current.filter((id) => id !== userId) : [...current, userId],
    );
  }

  function toggleSyncCalendar(calendarId: string) {
    setSyncIds((current) =>
      current.includes(calendarId) ? current.filter((id) => id !== calendarId) : [...current, calendarId],
    );
  }

  function handleSubmit(formEvent: React.FormEvent) {
    formEvent.preventDefault();
    if (!start || !end) return;
    if (!title.trim()) return setError("Give the event a title.");
    if (selectedUserIds.length === 0) return setError("Add at least one person.");

    const input: CalendarEventInput = {
      title: title.trim(),
      notes: notes.trim() || null,
      location: location.trim() || null,
      startAt: start,
      endAt: end,
      allDay,
      userIds: selectedUserIds,
      // Sent only when the form offered targets, so an edit with none can
      // never wipe the Google copies. The switch is per event and only shown
      // for an all-day event with a calendar ticked.
      syncCalendarIds: syncTargets.length > 0 ? syncIds : undefined,
      showBusyOnGoogle: syncTargets.length > 0 && allDay && syncIds.length > 0 ? showBusy : undefined,
    };

    setError(null);
    startTransition(async () => {
      if (isEdit) {
        const result = await updateCalendarEvent(defaultValues.id, input);
        if (result.error) return setError(result.error);
        router.push("/calendar");
        return;
      }
      const result = await createCalendarEvent(input);
      if (result.error) return setError(result.error);
      if (onSaved && result.id) return onSaved(result.id);
      router.push("/calendar");
    });
  }

  return (
    <form onSubmit={handleSubmit} className="@container">
      <div className={FORM_GRID_CLASSES}>
        <div className={FORM_COLUMN_CLASSES}>
          <p className={FORM_EYEBROW_CLASSES}>What and when</p>

          <Field label="Title">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoComplete="off"
              autoFocus
              onFocus={initialTitle ? (e) => e.currentTarget.setSelectionRange(e.currentTarget.value.length, e.currentTarget.value.length) : undefined}
              className="min-h-12 w-full rounded-xl bg-surface-2 px-4 text-base outline-none"
            />
          </Field>

          <label className="flex min-h-12 items-center justify-between rounded-xl bg-surface-2 px-4">
            <span className="text-base font-medium">All day</span>
            <input
              type="checkbox"
              checked={allDay}
              onChange={(e) => toggleAllDay(e.target.checked)}
              className="h-6 w-6 accent-accent"
            />
          </label>

          {start && end && (
            <EventDateTimeFields start={start} end={end} allDay={allDay} setStart={setStart} setEnd={setEnd} />
          )}
        </div>

        <div className={FORM_COLUMN_CLASSES}>
          <p className={FORM_EYEBROW_CLASSES}>Who and where</p>

          <EventPeopleField people={people} selectedUserIds={selectedUserIds} onToggle={togglePerson} />

          <Field label="Location" hint="Optional">
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              autoComplete="off"
              className="min-h-12 w-full rounded-xl bg-surface-2 px-4 text-base outline-none"
            />
          </Field>

          <Field label="Notes" hint="Optional">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full resize-y rounded-xl bg-surface-2 px-4 py-3 text-base outline-none"
            />
          </Field>

          <EventSyncToField
            targets={syncTargets}
            selectedIds={syncIds}
            onToggle={toggleSyncCalendar}
            allDay={allDay}
            showBusy={showBusy}
            onBusyChange={setShowBusy}
            source={defaultValues?.sourceCalendar ?? null}
          />

          {error && (
            <p role="alert" className="rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending || !start || !end}
            className={`min-h-12 w-full rounded-xl bg-accent text-base font-semibold text-accent-fg transition-opacity active:opacity-80 disabled:opacity-50 ${FORM_SAVE_WIDE_CLASSES}`}
          >
            {pending ? "Saving…" : isEdit ? "Save changes" : "Add event"}
          </button>
        </div>
      </div>
    </form>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm text-muted">
      <span className="mb-1 flex items-baseline justify-between">
        <span>{label}</span>
        {hint && <span className="text-xs">{hint}</span>}
      </span>
      {children}
    </label>
  );
}
