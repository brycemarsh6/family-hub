"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BackLink } from "./BackLink";
import { CalendarTaskSheet } from "./CalendarTaskSheet";
import { EmptyState } from "./EmptyState";
import { ListsPortal } from "./ListsSplit";
import { TodoNewTaskSheet } from "./TodoNewTaskSheet";
import { TodoRow } from "./TodoRow";
import { UndoBar } from "./UndoBar";
import { completeTask, uncompleteTask } from "@/app/actions/tasks";
import type { CalendarDate } from "@/lib/householdDate";
import { listColorVar } from "@/lib/lists/listLook";
import type { TodoGroupKey } from "@/lib/lists/todoGroups";
import {
  EMPTY_TODO_BODY,
  EMPTY_TODO_TITLE,
  HIDE,
  LISTS_PAGE_TITLE,
  NEW_TASK,
  SHOW,
  TODO_GROUP_LABELS,
  TODO_TITLE,
  doneCount,
} from "@/lib/listVocabulary";
import { mayCompleteTask } from "@/lib/taskUndoRules";
import type { CalendarPersonView, CalendarTaskView } from "@/lib/types";
import { useTaskDone } from "@/lib/useTaskDone";
import { useOptimisticRun } from "@/lib/useOptimisticRun";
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
  currentUserId,
  canManage,
  isTablet,
}: {
  today: CalendarDate;
  groups: { key: TodoGroupKey; tasks: CalendarTaskView[] }[];
  done: CalendarTaskView[];
  people: CalendarPersonView[];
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
  const refresh = () => router.refresh();

  const openCount = groups.reduce((sum, group) => sum + group.tasks.length, 0);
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
      <h1
        className="mb-3 flex items-center gap-2 text-3xl font-bold tracking-tight @min-[52rem]:hidden"
        style={{ color: listColorVar("sage") }}
      >
        {TODO_TITLE}
      </h1>
      <h2
        className="mb-3 hidden items-center gap-2 text-3xl font-bold tracking-tight @min-[52rem]:flex"
        style={{ color: listColorVar("sage") }}
      >
        {TODO_TITLE}
      </h2>

      {groups.map((group) => (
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
          <EmptyState emoji="✅" title={EMPTY_TODO_TITLE} hint={EMPTY_TODO_BODY} />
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
                <span className="h-6 w-6 rounded-full border-2 border-dashed border-line-strong" />
              </span>
              <span className="text-base text-muted">{NEW_TASK}</span>
            </button>
          </li>
        </ul>
      )}

      {done.length > 0 && (
        <div className="mt-4 flex items-center justify-between px-1">
          <span className="text-sm text-muted">{doneCount(done.length)}</span>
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

      {showDone && done.length > 0 && (
        <ul className="mt-2 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {done.map(renderRow)}
        </ul>
      )}

      {(selectedTask || newOpen || bar) && (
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
          {bar && <UndoBar key={bar.id} {...bar} onClose={closeBar} />}
        </ListsPortal>
      )}
    </div>
  );
}
