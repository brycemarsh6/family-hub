"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Flag, Repeat, type LucideIcon } from "lucide-react";
import { createTask, updateTask, type CreateTaskResult, type TaskInput } from "@/app/actions/tasks";
import { allDayInstantToLocalDay, localDayToAllDayInstant } from "@/lib/calendarDates";
import { parseLocalDateString } from "./EventDateTimeFields";
import { EventPeopleField } from "./EventPeopleField";
import { ToggleSwitch } from "./ToggleSwitch";
import { TASK_DEADLINE_LABEL, TASK_DO_IT_ON_LABEL } from "@/lib/taskVocabulary";
import { useToday } from "@/lib/useToday";
import type { CalendarPersonView } from "@/lib/types";

/** Local "YYYY-MM-DD" for the native date input — the same private helper
 * EventDateTimeFields.tsx keeps for its own job (that file only exports
 * parseLocalDateString, the one conversion EventForm needs back from it).
 * This per-file copy is grandfathered debt, not a pattern to cite — per
 * STRUCTURE.md's One-source-of-truth section, local-calendar-date string
 * conversions belong in src/lib/mealPlanDates.ts, and the existing copies
 * (this one, EventDateTimeFields.tsx's own) get migrated there together in
 * one dedicated mission rather than piecemeal. */
function toDateInputValue(date: Date): string {
  const [y, m, d] = [date.getFullYear(), date.getMonth() + 1, date.getDate()];
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export type TaskFormDefaults = {
  id: string;
  title: string;
  details: string;
  /** The stored UTC-midnight instant (Task.dueDate) — converted to a local
   * calendar day once, in the constructor below, via
   * allDayInstantToLocalDay. Never read with local getters directly. Null
   * for a task with no "Do it on" day (Quick Lists L2). */
  dueDate: Date | null;
  /** The task's Hard deadline (stored UTC-midnight instant, converted like dueDate). Null for none. */
  deadline: Date | null;
  userIds: string[];
};

/**
 * One form for both New and Edit (the EventForm/RecipeForm precedent).
 * Calls createTask/updateTask with a plain object, not useActionState +
 * FormData — TaskForm composes a real Date client-side (the due-date
 * field) before calling either action, same reasoning as EventForm.
 *
 * Deliberately does NOT reuse EventDateTimeFields: that component is built
 * for a start/end RANGE (two dates, a duration, an all-day day-span) and a
 * task has exactly one all-day due date — contorting a range picker into a
 * single-date field would mean threading a fake "end" through it for no
 * reason. A plain native date input, converted through the same
 * localDayToAllDayInstant/allDayInstantToLocalDay pair EventDateTimeFields
 * itself uses for all-day dates, is the whole job here.
 *
 * "Repeat · coming soon" is a real `<button disabled>` — rrule has no UI
 * until K4 (see actions/tasks.ts's own header comment). It's shown so the
 * eventual control has a fixed place to land, per this app's "no feature
 * is stubbed out early" rule, with the disabled state genuinely disabled
 * rather than merely looking that way.
 *
 * Two ways to finish a save (mission-14/C6): the standalone `/calendar/
 * new/task` page has nowhere to go but the calendar, so it keeps the
 * original `router.push("/calendar")`. TaskDetailSheet's inline edit view
 * has no route to push to (it's a sheet already sitting over the
 * calendar) and needs the saved fields back to update its own local
 * `current` state without a re-fetch — so when `onSaved` is supplied, it's
 * called instead of navigating, and navigation never happens. This is what
 * let TaskDetailSheet drop its own standalone copy of this form (built
 * before this form's own edit support was discovered) rather than
 * keeping two task-editing forms in the app.
 */
export function TaskForm({
  people, // full household roster, kids included — a task can be FOR a kid
  currentUserId,
  defaultValues,
  initialDateISO, // "YYYY-MM-DD" day in view when "+" was tapped, ignored
  // once editing — a string, built into a Date only here (see new/task/page.tsx).
  initialTitle,
  initialUserIds,
  startWithNoDay = false,
  onSaved,
}: {
  people: CalendarPersonView[];
  /** Only read to seed a brand-new task's default person (see
   * selectedUserIds below) — the sheet's inline edit passes no value,
   * since `defaultValues.userIds` is always non-empty there (the server
   * refuses a task with no people; see actions/tasks.ts). */
  currentUserId?: string;
  defaultValues?: TaskFormDefaults;
  initialDateISO?: string;
  /** Seeds the title of a new task (Weekly Planning's quick picks). */
  initialTitle?: string;
  /** Who a new task starts ticked for, instead of just the current user (Weekly Planning's schedule sheet). */
  initialUserIds?: string[];
  /** A new task starts with "Do it on" OFF (Quick Lists L3's To-do list). Ignored when editing. */
  startWithNoDay?: boolean;
  /** Supplied only by TaskDetailSheet's inline edit view. When present,
   * a successful save calls this instead of `router.push("/calendar")` —
   * see this component's own header comment for why. */
  onSaved?: (updated: {
    /** The new task's id after a create, `defaultValues.id` after an edit. */
    id: string;
    title: string;
    details: string | null;
    dueDate: Date | null;
    deadline: Date | null;
    people: CalendarPersonView[];
  }) => void;
}) {
  const router = useRouter();
  const isEdit = defaultValues !== undefined;

  const [title, setTitle] = useState(defaultValues?.title ?? initialTitle ?? "");
  const [details, setDetails] = useState(defaultValues?.details ?? "");
  // Two optional days, each behind its own switch. A new task starts with
  // "Do it on" ON (seeded below, unless `startWithNoDay`) and "Hard deadline" OFF; an edit shows what is stored.
  const [doItOn, setDoItOn] = useState(isEdit ? defaultValues.dueDate !== null : !startWithNoDay);
  const [dueDay, setDueDay] = useState<Date | null>(
    defaultValues?.dueDate ? allDayInstantToLocalDay(defaultValues.dueDate) : null,
  );
  const [hasDeadline, setHasDeadline] = useState(defaultValues?.deadline != null);
  const [deadlineDay, setDeadlineDay] = useState<Date | null>(
    defaultValues?.deadline ? allDayInstantToLocalDay(defaultValues.deadline) : null,
  );
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>(
    defaultValues?.userIds ?? initialUserIds ?? (currentUserId ? [currentUserId] : []),
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Day-granular only — a task's due date has no time component, so
  // useToday() (local midnight, null during SSR/first client render) is
  // enough; EventForm's own minute-ticking clock exists for its hour/minute
  // seeding, which a task doesn't need.
  const today = useToday();

  // Fires once (guarded by dueDay === null and the switch being on), then never overwrites the
  // user's own pick — same "adjust state during render" pattern EventForm
  // uses for its start/end seed, for the same reason (a plain
  // useEffect+setState trips this repo's lint rule; see EventForm.tsx's
  // subscribeToClock comment).
  if (!isEdit && doItOn && dueDay === null && today !== null) {
    setDueDay(initialDateISO ? parseLocalDateString(initialDateISO) : today);
  }

  function togglePerson(userId: string) {
    setSelectedUserIds((current) =>
      current.includes(userId) ? current.filter((id) => id !== userId) : [...current, userId],
    );
  }

  // A switch that is on needs its day set before saving.
  const daysReady = (!doItOn || dueDay !== null) && (!hasDeadline || deadlineDay !== null);

  function handleSubmit(formEvent: React.FormEvent) {
    formEvent.preventDefault();
    if (!daysReady) return;
    if (!title.trim()) return setError("Give the task a title.");
    if (selectedUserIds.length === 0) return setError("Add at least one person.");

    const input: TaskInput = {
      title: title.trim(),
      details: details.trim() || null,
      dueDate: doItOn && dueDay ? localDayToAllDayInstant(dueDay) : null,
      deadline: hasDeadline && deadlineDay ? localDayToAllDayInstant(deadlineDay) : null,
      userIds: selectedUserIds,
    };

    setError(null);
    startTransition(async () => {
      const result = isEdit
        ? await updateTask(defaultValues.id, input)
        : await createTask(input);
      if (result.error) return setError(result.error);
      const savedId = isEdit ? defaultValues.id : (result as CreateTaskResult).id;
      if (onSaved && savedId) {
        onSaved({
          id: savedId,
          title: input.title,
          details: input.details ?? null,
          dueDate: input.dueDate,
          deadline: input.deadline,
          people: people.filter((person) => selectedUserIds.includes(person.userId)),
        });
        return;
      }
      router.push("/calendar");
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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

      <Field label="Details" hint="Optional">
        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          rows={3}
          className="w-full resize-y rounded-xl bg-surface-2 px-4 py-3 text-base outline-none"
        />
      </Field>

      <EventPeopleField people={people} selectedUserIds={selectedUserIds} onToggle={togglePerson} />

      <div className="rounded-xl bg-surface-2">
        <DayRow
          icon={CalendarDays}
          label={TASK_DO_IT_ON_LABEL}
          on={doItOn}
          day={dueDay}
          onToggle={(next) => {
            setDoItOn(next);
            if (next && dueDay === null) setDueDay(today);
          }}
          onDay={setDueDay}
        />
        <div className="mx-4 border-t border-line" />
        <DayRow
          icon={Flag}
          label={TASK_DEADLINE_LABEL}
          on={hasDeadline}
          day={deadlineDay}
          onToggle={(next) => {
            setHasDeadline(next);
            // Starts on the "Do it on" day when that is on, else today.
            if (next && deadlineDay === null) setDeadlineDay(doItOn && dueDay ? dueDay : today);
          }}
          onDay={setDeadlineDay}
        />
      </div>

      <button
        type="button"
        disabled
        className="flex min-h-12 items-center gap-3 rounded-xl bg-surface-2 px-4 text-muted disabled:opacity-50"
      >
        <Repeat aria-hidden="true" size={18} />
        <span className="text-base font-medium">Repeat · coming soon</span>
      </button>

      {error && (
        <p role="alert" className="rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending || !daysReady}
        className="min-h-12 w-full rounded-xl bg-accent text-base font-semibold text-accent-fg transition-opacity active:opacity-80 disabled:opacity-50"
      >
        {pending ? "Saving…" : isEdit ? "Save changes" : "Add task"}
      </button>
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

/** One switch row of the days card: icon, label, the day (native date input) when on, the switch at the right. */
function DayRow({
  icon: Icon,
  label,
  on,
  day,
  onToggle,
  onDay,
}: {
  icon: LucideIcon;
  label: string;
  on: boolean;
  day: Date | null;
  onToggle: (next: boolean) => void;
  onDay: (day: Date) => void;
}) {
  return (
    <div className="flex min-h-12 items-center gap-3 px-4 py-2">
      <Icon aria-hidden="true" size={18} className="shrink-0 text-muted" />
      <div className="min-w-0 flex-1">
        <p className="text-base font-medium text-fg">{label}</p>
        {on && (
          <input
            type="date"
            aria-label={`${label} day`}
            value={day ? toDateInputValue(day) : ""}
            onChange={(e) => {
              if (!e.target.value) return;
              onDay(parseLocalDateString(e.target.value));
            }}
            className="mt-1 min-h-12 w-full rounded-xl bg-surface px-4 text-base outline-none"
          />
        )}
      </div>
      <ToggleSwitch checked={on} onChange={onToggle} label={label} />
    </div>
  );
}
