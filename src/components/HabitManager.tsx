"use client";

import { useOptimistic } from "react";
import Link from "next/link";
import { Archive, CalendarDays, ChevronRight, Plus, RotateCcw, SlidersHorizontal } from "lucide-react";
import { EmptyState } from "./EmptyState";
import { HabitPicture } from "./HabitPicture";
import { QUIT_TAG_CLASS } from "./HabitRow";
import { SortableList } from "./SortableList";
import { reorderHabits, restoreHabit } from "@/app/actions/habits";
import { refillSlots } from "@/lib/habits/habitRows";
import { editHabitHref, choreChartHref, newHabitHref } from "@/lib/habitsManage";
import { lifeAreaInfo, toLifeArea } from "@/lib/goalVocabulary";
import {
  CHORE_CHART_LABELS,
  HABIT_SCHEDULE_SHORT_LABELS,
  MANAGE_LABELS,
  TIME_OF_DAY_LABELS,
  habitWhoLabel,
  parseWeekdayMask,
  toHabitSchedule,
} from "@/lib/habitVocabulary";
import type { HabitManagerItem } from "@/lib/habitsRead";
import { TRACKING_WEEKDAYS } from "@/lib/householdDate";
import { FULL_DAY_NAMES, SHORT_DAY_NAMES } from "@/lib/mealPlanDates";
import { useOptimisticRun } from "@/lib/useOptimisticRun";


const CARD = "rounded-2xl border border-line bg-surface px-3";
const SECTION_HEADING = "mt-5 mb-1.5 flex items-baseline justify-between text-sm font-semibold uppercase tracking-wide text-muted";

type ManagerState = { active: HabitManagerItem[]; archived: HabitManagerItem[] };
type ManagerChange = { type: "order"; ids: string[] } | { type: "restore"; id: string };

/** Applies a change the instant it is made: a new order of the active list, or one archived row coming back at the end. */
function applyManagerChange(state: ManagerState, change: ManagerChange): ManagerState {
  if (change.type === "order") {
    const byId = new Map(state.active.map((item) => [item.id, item]));
    const ordered = change.ids.flatMap((id) => byId.get(id) ?? []);
    return { ...state, active: ordered };
  }
  const restored = state.archived.find((item) => item.id === change.id);
  if (!restored) return state;
  return {
    active: [...state.active, { ...restored, archived: false }],
    archived: state.archived.filter((item) => item.id !== change.id),
  };
}

/** "Every day", "Wednesdays", "Mon, Wed, Fri", "3 times a week", "6 hours a week": the schedule in words. */
function scheduleText(item: HabitManagerItem): string {
  if (item.hours) return item.hours.text; // "6 hours a week" (decision 199)
  const schedule = toHabitSchedule(item.schedule);
  if (schedule === "weekdays") {
    const days = parseWeekdayMask(item.weekdays) ?? [];
    if (days.length === 1) return `${FULL_DAY_NAMES[days[0]]}s`;
    if (days.length > 1) return TRACKING_WEEKDAYS.filter((day) => days.includes(day)).map((day) => SHORT_DAY_NAMES[day]).join(", ");
  }
  if (schedule === "weekly" && item.times) return `${item.times} ${item.times === 1 ? "time" : "times"} a week`;
  if (schedule === "monthly" && item.times) return `${item.times} ${item.times === 1 ? "time" : "times"} a month`;
  return HABIT_SCHEDULE_SHORT_LABELS[schedule];
}

/** The small grey line under a title: schedule, who, time of day, life area, carry-over. */
function detailLine(item: HabitManagerItem): string {
  const parts = [scheduleText(item)];
  const people = item.participantIds.length;
  if (people > 1) parts.push(habitWhoLabel({ people, everyone: item.everyone, sharing: item.sharing }));
  if (item.timeOfDay) parts.push(TIME_OF_DAY_LABELS[item.timeOfDay]);
  const area = toLifeArea(item.lifeArea);
  if (area) parts.push(lifeAreaInfo(area).short);
  if (item.carryOver) parts.push("Carries over");
  return parts.join(" · ");
}

function RowBody({ item }: { item: HabitManagerItem }) {
  return (
    <>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
        <HabitPicture picture={item.picture} title={item.title} icon={item.icon} kind={item.kind} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-base font-semibold">{item.title}</span>
          {item.mode === "quit" && <span className={QUIT_TAG_CLASS}>Quit</span>}
        </div>
        <span className="text-sm text-muted">{detailLine(item)}</span>
      </div>
    </>
  );
}

/**
 * The manager: your habits and chores in your own order (drag the grip), tap a
 * row to edit it, and an Archived list with Restore. Habits and Chores are two
 * lists, but the saved order is one list: a drag only reshuffles the slots its
 * own list already held, so the Today order of the other kind never moves.
 * Reordering and restoring show at once and are put right if the save fails.
 */
export function HabitManager({
  active,
  archived,
  personParam,
  canReorder,
  subjectName,
  own,
}: {
  active: HabitManagerItem[];
  archived: HabitManagerItem[];
  /** The `?person=` that carries this list's person through the links: null for your own list. */
  personParam: string | null;
  /** Show the drag grip (the server's `canReorderListOf`, passed down). */
  canReorder: boolean;
  /** The list person's first name, for the empty state of someone else's list. */
  subjectName: string;
  /** Your own list (the settings card shows only here). */
  own: boolean;
}) {
  const [state, applyOptimistic] = useOptimistic<ManagerState, ManagerChange>({ active, archived }, applyManagerChange);
  const { run, error } = useOptimisticRun(applyOptimistic);

  function reorderWithin(groupIds: string[]) {
    // Put the group's new order into the slots the group held in the full list.
    const ids = refillSlots(state.active.map((item) => item.id), groupIds);
    run({ type: "order", ids }, () => reorderHabits(ids, personParam ?? undefined));
  }

  const groups = [
    { kind: "habit" as const, heading: "Habits", items: state.active.filter((item) => item.kind === "habit") },
    { kind: "chore" as const, heading: "Chores", items: state.active.filter((item) => item.kind === "chore") },
  ];

  return (
    <div>
      <Link
        href={newHabitHref(personParam)}
        className="mt-4 inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-accent px-4 text-sm font-semibold text-accent-fg"
      >
        <Plus aria-hidden="true" size={18} />
        Add a habit or chore
      </Link>

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-warn-soft px-3 py-2 text-sm text-warn">
          {error}
        </p>
      )}

      {state.active.length === 0 && (
        <div className="mt-5">
          <EmptyState emoji="🌱" title={MANAGE_LABELS.emptyTitle} hint={own ? MANAGE_LABELS.emptyOwn : MANAGE_LABELS.emptyOther(subjectName)} />
        </div>
      )}

      {/* Habits left, Chores right from a 45rem container (the page fits whatever room the Sidebar leaves);
          a lone group takes the left column and never stretches (STRUCTURE.md "Wide pages" rule 3). */}
      <div className="@container">
        <div className="grid grid-cols-1 items-start gap-x-4 @min-[45rem]:grid-cols-2">
      {groups.map(
        (group) =>
          group.items.length > 0 && (
            <section key={group.kind}>
              <h2 className={SECTION_HEADING}>
                <span>{group.heading}</span>
                <span className="font-normal normal-case tracking-normal">{group.items.length}</span>
              </h2>
              <div className={CARD}>
                <SortableList
                  items={group.items}
                  label={(item) => item.title}
                  onReorder={(ids) => reorderWithin(ids)}
                  className="divide-y divide-line"
                  itemClassName="flex min-h-15 items-center gap-3"
                  renderItem={(item, { grip }) => (
                    <>
                      <Link
                        href={editHabitHref(item.id, personParam)}
                        className="flex min-h-15 min-w-0 flex-1 items-center gap-3 self-stretch"
                        aria-label={`Edit ${item.title}`}
                      >
                        <RowBody item={item} />
                      </Link>
                      {canReorder && grip}
                    </>
                  )}
                />
              </div>
            </section>
          ),
      )}
        </div>
      </div>

      {/* Second grid, same columns: the two links stay in the left column, Archived spans their rows on the right.
          DOM order stays chart, Archived, settings so a phone reads as it always has. */}
      <div className="@container">
        <div className="grid grid-cols-1 items-start gap-x-4 @min-[45rem]:grid-cols-2">
      <Link href={choreChartHref(personParam)} className={`${CARD} mt-5 flex min-h-15 items-center gap-3 py-1.5 @min-[45rem]:col-start-1`}>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-fg">
          <CalendarDays aria-hidden="true" size={20} />
        </div>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-base font-semibold">{CHORE_CHART_LABELS.title}</span>
          <span className="text-sm text-muted">{CHORE_CHART_LABELS.manageHint}</span>
        </span>
        <ChevronRight aria-hidden="true" size={18} className="shrink-0 text-muted" />
      </Link>

      {state.archived.length > 0 && (
        <section className="@min-[45rem]:col-start-2 @min-[45rem]:row-span-2 @min-[45rem]:row-start-1">
          <h2 className={SECTION_HEADING}>
            <span className="inline-flex items-center gap-1.5">
              <Archive aria-hidden="true" size={14} />
              Archived
            </span>
            <span className="font-normal normal-case tracking-normal">{state.archived.length}</span>
          </h2>
          <p className="mb-1.5 text-sm text-muted">Stats kept, can be brought back.</p>
          <ul className={`${CARD} divide-y divide-line`}>
            {state.archived.map((item) => (
              <li key={item.id} className="flex min-h-15 items-center gap-3">
                <Link
                  href={editHabitHref(item.id, personParam)}
                  className="flex min-h-15 min-w-0 flex-1 items-center gap-3 self-stretch"
                  aria-label={`Edit ${item.title}`}
                >
                  <RowBody item={item} />
                  <ChevronRight aria-hidden="true" size={18} className="shrink-0 text-muted" />
                </Link>
                <button
                  type="button"
                  onClick={() => run({ type: "restore", id: item.id }, () => restoreHabit(item.id))}
                  aria-label={`Restore ${item.title}`}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-surface-2 px-3 text-sm font-semibold"
                >
                  <RotateCcw aria-hidden="true" size={16} />
                  Restore
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {own && (
      <Link href="/settings" className={`${CARD} mt-5 flex min-h-15 items-center gap-3 py-1.5 @min-[45rem]:col-start-1`}>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-fg">
          <SlidersHorizontal aria-hidden="true" size={20} />
        </div>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-base font-semibold">My Habits &amp; Chores settings</span>
          <span className="text-sm text-muted">Show streaks and more</span>
        </span>
        <ChevronRight aria-hidden="true" size={18} className="shrink-0 text-muted" />
      </Link>
      )}
        </div>
      </div>
    </div>
  );
}
