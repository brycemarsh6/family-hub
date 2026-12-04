"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AvatarBadge } from "./AvatarBadge";
import { BackLink } from "./BackLink";
import { CalendarTaskSheet } from "./CalendarTaskSheet";
import { EmptyState } from "./EmptyState";
import { FilterButton } from "./FilterButton";
import { FilterSheetFrame } from "./FilterSheetFrame";
import { ListsPortal } from "./ListsSplit";
import { PeopleFilterSection } from "./PeopleFilterSection";
import { RoundCheck } from "./RoundCheck";
import { useTabletViewing } from "./TabletViewingProvider";
import { TodoNewTaskSheet } from "./TodoNewTaskSheet";
import { TodoRow } from "./TodoRow";
import { UndoBar } from "./UndoBar";
import { completeTask, uncompleteTask } from "@/app/actions/tasks";
import { HABIT_FILTER_LABELS } from "@/lib/habitVocabulary";
import type { CalendarDate } from "@/lib/householdDate";
import type { HouseholdPerson } from "@/lib/householdPeople";
import { listColorVar } from "@/lib/lists/listLook";
import { filterTodoGroups, filterTodoTasks, todoFilterCount, todoShownPeople } from "@/lib/lists/todoFilter";
import type { TodoGroupKey } from "@/lib/lists/todoGroups";
import {
  EMPTY_TODO_BODY,
  EMPTY_TODO_FILTERED_BODY,
  EMPTY_TODO_TITLE,
  HIDE,
  LISTS_PAGE_TITLE,
  NEW_TASK,
  SHOW,
  SHOWING,
  SHOW_EVERYONE,
  TODO_GROUP_LABELS,
  TODO_TITLE,
  doneCount,
  todoShowingNames,
} from "@/lib/listVocabulary";
import { mayCompleteTask } from "@/lib/taskUndoRules";
import type { CalendarPersonView, CalendarTaskView } from "@/lib/types";
import { useTaskDone } from "@/lib/useTaskDone";
import { useOptimisticRun } from "@/lib/useOptimisticRun";
import { useTodoFilter } from "@/lib/useTodoFilter";
import { useUndoBar } from "@/lib/useUndoBar";

/**
 * The To-do list's page body (Quick Lists L3): the page owns the guard and the
 * read. One `useUndoBar` and one `useTaskDone` cover every task on screen, as
 * the Calendar's search page does. Checking runs the Calendar's own
 * `completeTask`, so there is no second write path.
 */
export function TodoView({
  today,
  groups,
  done,
  people,
  filterPeople,
  currentUserId,
  canManage,
  isTablet,
}: {
  today: CalendarDate;
  groups: { key: TodoGroupKey; tasks: CalendarTaskView[] }[];
  done: CalendarTaskView[];
  people: CalendarPersonView[];
  /** Who the People filter lists (the household). */
  filterPeople: HouseholdPerson[];
  currentUserId: string;
  canManage: boolean;
  isTablet: boolean;
}) {
  const router = useRouter();
  const { bar, showBar, closeBar } = useUndoBar();
  const serverTasks = useMemo(() => [...groups.flatMap((group) => group.tasks), ...done], [groups, done]);
  const { applyDone, clearTaskDone, onTaskCompleted, markNotDone } = useTaskDone(serverTasks, {
    showBar,
    closeBar,
    uncomplete: uncompleteTask,
  });
  const [showDone, setShowDone] = useState(false);
  const [selectedTask, setSelectedTask] = useState<CalendarTaskView | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const refresh = () => router.refresh();

  // The People filter (mission 117): per login, and per face on the Tablet. The rule is lists/todoFilter.ts.
  const viewingId = useTabletViewing()?.viewingId ?? null;
  const { hidden, toggle, showEveryone } = useTodoFilter(
    currentUserId,
    viewingId,
    filterPeople.map((person) => person.id),
  );
  const shownGroups = useMemo(() => filterTodoGroups(groups, hidden), [groups, hidden]);
  const shownDone = useMemo(() => filterTodoTasks(done, hidden), [done, hidden]);
  const shownPeople = todoShownPeople(filterPeople, hidden);

  const openCount = shownGroups.reduce((sum, group) => sum + group.tasks.length, 0);
  const hasOpenTasks = groups.some((group) => group.tasks.length > 0);
  const activePeople = people.filter((person) => !person.deactivated);

  function fail(message: string) {
    showBar({ message, tone: "warn" });
  }

  // The tick is drawn first (useTaskDone), outside run's transition; run only saves, and on any
  // failure (the server's reason or a dropped connection) drops the tick and puts the line on the bar.
  const { run } = useOptimisticRun<never>(() => {});

  function check(task: CalendarTaskView) {
    onTaskCompleted(task.id, refresh);
    run(null, () => completeTask(task.id), refresh, (message) => {
      clearTaskDone(task.id);
      fail(message);
    });
  }

  function uncheck(task: CalendarTaskView) {
    // Closes this task's "Task completed" bar; the null override set next still wins.
    clearTaskDone(task.id);
    markNotDone(task.id);
    run(null, () => uncompleteTask(task.id), refresh, (message) => {
      clearTaskDone(task.id);
      fail(message);
    });
  }

  // A checked task is un-checked only by whoever the sheet lets (parents); everyone else has the Undo bar.
  function renderRow(source: CalendarTaskView) {
    const [task] = applyDone([source]);
    const checked = task.completedAt !== null;
    const canCheck = checked
      ? canManage
      : mayCompleteTask({ canManage, isMine: task.isMine, isTablet });
    return (
      <TodoRow
        key={task.id}
        task={task}
        today={today}
        checked={checked}
        canCheck={canCheck}
        onToggle={() => (checked ? uncheck(task) : check(task))}
        onOpen={() => setSelectedTask(task)}
      />
    );
  }

  return (
    <div>
      {/* On a wide screen the lists beside this pane are the way back. */}
      <div className="@min-[52rem]:hidden">
        <BackLink href="/lists" label={LISTS_PAGE_TITLE} />
      </div>

      {/* The page's h1 on one screen, an h2 under "Lists" when both panes show (display:none keeps the other out of the outline). */}
      <div className="mb-3 flex items-center justify-between gap-3">
        <h1
          className="flex items-center gap-2 text-3xl font-bold tracking-tight @min-[52rem]:hidden"
          style={{ color: listColorVar("sage") }}
        >
          {TODO_TITLE}
        </h1>
        <h2
          className="hidden items-center gap-2 text-3xl font-bold tracking-tight @min-[52rem]:flex"
          style={{ color: listColorVar("sage") }}
        >
          {TODO_TITLE}
        </h2>
        {filterPeople.length > 0 && <FilterButton count={todoFilterCount(hidden)} onClick={() => setFilterOpen(true)} />}
      </div>

      {hidden.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-line bg-surface py-1 pl-3 pr-1">
          {shownPeople.length > 0 && (
            <span className="flex shrink-0 items-center" aria-hidden="true">
              {shownPeople.slice(0, 4).map((person, index) => (
                <AvatarBadge
                  key={person.id}
                  displayName={person.displayName}
                  avatarColor={person.avatarColor}
                  size={28}
                  className={`ring-2 ring-surface ${index > 0 ? "-ml-2" : ""}`}
                />
              ))}
            </span>
          )}
          <p className="min-w-[8rem] flex-1 text-sm text-muted">
            {SHOWING} <span className="font-semibold text-fg">{todoShowingNames(shownPeople.map((person) => person.displayName))}</span>
          </p>
          <button type="button" onClick={showEveryone} className="ml-auto min-h-11 shrink-0 rounded-lg px-3 text-sm font-semibold text-accent active:opacity-70">
            {SHOW_EVERYONE}
          </button>
        </div>
      )}

      {shownGroups.map((group) => (
        <section key={group.key} className="mb-4">
          <h3
            className={`mb-2 px-1 text-xs font-semibold uppercase tracking-wide ${
              group.key === "overdue" ? "text-warn" : "text-muted"
            }`}
          >
            {TODO_GROUP_LABELS[group.key]}
          </h3>
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {group.tasks.map(renderRow)}
          </ul>
        </section>
      ))}

      {openCount === 0 && (
        <div className="mb-4">
          {/* The filter hid every task: a magnifier, not a check, so it never reads as "all done" (Bryce, 2026-12-04). */}
          <EmptyState
            emoji={hasOpenTasks ? "🔍" : "✅"}
            title={EMPTY_TODO_TITLE}
            hint={hasOpenTasks ? EMPTY_TODO_FILTERED_BODY : EMPTY_TODO_BODY}
          />
        </div>
      )}

      {canManage && (
        <ul className="overflow-hidden rounded-2xl border border-line bg-surface">
          <li>
            <button
              type="button"
              onClick={() => setNewOpen(true)}
              className="flex min-h-14 w-full items-center pr-4 text-left active:bg-surface-2"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center" aria-hidden="true">
                <RoundCheck dashed />
              </span>
              <span className="text-base text-muted">{NEW_TASK}</span>
            </button>
          </li>
        </ul>
      )}

      {shownDone.length > 0 && (
        <div className="mt-4 flex items-center justify-between px-1">
          <span className="text-sm text-muted">{doneCount(shownDone.length)}</span>
          <button
            type="button"
            onClick={() => setShowDone((current) => !current)}
            aria-expanded={showDone}
            className="min-h-11 rounded-lg px-3 text-sm font-semibold text-accent active:opacity-70"
          >
            {showDone ? HIDE : SHOW}
          </button>
        </div>
      )}

      {showDone && shownDone.length > 0 && (
        <ul className="mt-2 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {shownDone.map(renderRow)}
        </ul>
      )}

      {(selectedTask || newOpen || filterOpen || bar) && (
        <ListsPortal>
          {selectedTask && (
            <CalendarTaskSheet
              task={selectedTask}
              people={people}
              canManage={canManage}
              isTablet={isTablet}
              onClose={() => setSelectedTask(null)}
              onTaskCompleted={onTaskCompleted}
              clearTaskDone={clearTaskDone}
              refresh={refresh}
            />
          )}
          {newOpen && (
            <TodoNewTaskSheet
              people={activePeople}
              currentUserId={currentUserId}
              onSaved={() => {
                setNewOpen(false);
                refresh();
              }}
              onClose={() => setNewOpen(false)}
            />
          )}
          {filterOpen && (
            <FilterSheetFrame title={HABIT_FILTER_LABELS.title} onClose={() => setFilterOpen(false)}>
              <PeopleFilterSection people={filterPeople} hiddenPeople={hidden} onTogglePerson={toggle} />
            </FilterSheetFrame>
          )}
          {bar && <UndoBar key={bar.id} {...bar} onClose={closeBar} />}
        </ListsPortal>
      )}
    </div>
  );
}
