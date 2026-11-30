"use client";

import { useEffect, useState, useTransition } from "react";
import { Check, ChevronLeft, MoreVertical, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { AvatarBadge } from "./AvatarBadge";
import { TaskForm } from "./TaskForm";
import { completeTask, deleteTask, uncompleteTask } from "@/app/actions/tasks";
import { allDayInstantToLocalDay } from "@/lib/calendarDates";
import { TASK_ANYTIME_LABEL, taskDeadlineLine, taskDoItOnLine } from "@/lib/taskVocabulary";
import { mayCompleteTask } from "@/lib/taskUndoRules";
import { formatDayLabel } from "@/lib/mealPlanDates";
import type { CalendarPersonView, CalendarTaskView } from "@/lib/types";

/**
 * The house bottom sheet for one task, opened by tapping its card
 * (mission-14/C4 — DaySection/TaskCard's `onOpenTask` was wired to a no-op
 * by C3, this is what makes it real). Same `view` state-machine shape as
 * EventDetailSheet (main / menu), plus a third `edit` view — which renders
 * the real `TaskForm` (mission-14/C6), not a second task-editing form.
 * C4/C5 forbade touching TaskForm.tsx and so built a standalone copy of
 * it in its own file; C6 discovered TaskForm already implements edit
 * (`defaultValues`, `isEdit`, `updateTask`) and had simply never been
 * given a caller that used it, and folded the two back into one.
 *
 * Edit is INLINE here, not a route push the way EventDetailSheet's Edit
 * button navigates to `/calendar/[id]/edit`. That's a boundary
 * consequence, not a style preference: there is no task-edit route, so
 * there's nowhere to navigate Edit to. The full household roster flows
 * page.tsx → CalendarViews.tsx → here → TaskForm, so People is a real
 * reassignable picker (EventPeopleField), not a static echo of who's
 * currently on the task.
 */
export function TaskDetailSheet({
  task,
  people,
  canManage,
  isTablet,
  onClose,
  onChanged,
  onCompleted,
  onDeleted,
}: {
  /** `task.isMine` (per D3, computed server-side in page.tsx) is what
   * `canComplete` below reads — a per-task boolean, never a role or user
   * object, that decides ONLY whether a control that would be refused
   * server-side is drawn at all. `completeTask`'s own membership guard
   * (actions/tasks.ts) is the real gate, reached independently of it
   * every time. */
  task: CalendarTaskView;
  /** The household roster — page.tsx's parallel `db.user.findMany`
   * (mission-14/C5): active, PLUS anyone already assigned to a task
   * somewhere in the PAGE's own fetched window (mission-16/C8, Captain's
   * N5). Read this as "the roster for tasks near today," not "every task
   * this sheet could ever be opened for."
   *
   * mission-16/C10 — the C8 comment that used to live here claimed
   * `current.task` is always one of the tasks that window query already
   * covers. **That's false for ScheduleView**, which fetches tasks
   * client-side in chunks that auto-extend far past the page's own
   * ±61-day roster window (Vision measured a September landing loading
   * through January 2027 after one scroll gesture) — a task from out
   * there can open this sheet with a deactivated assignee this `people`
   * prop has no opinion on at all. Fixed not by widening this prop
   * further (a window will always eventually be too narrow for SOME far
   * task) but by carrying `deactivated` on the task's OWN people
   * (CalendarTaskView, set in both page.tsx and fetchTasks) and merging
   * any of `current.people` this roster is missing — see `editorRoster`
   * below, which is what actually reaches TaskForm. */
  people: CalendarPersonView[];
  canManage: boolean;
  /** The Tablet login: it may check off any task (`tabletMayCompleteAnyTask`,
   * computed in page.tsx). Like `canManage`, it decides only what is drawn. */
  isTablet: boolean;
  onClose: () => void;
  /** Called after a successful mark-complete/uncomplete/edit — the parent
   * refreshes the page's own data (there's no client-side task list to
   * splice locally, same reasoning as EventDetailSheet's onDeleted). Sheet
   * stays open; local state below already reflects the change.
   *
   * `updated` is supplied ONLY on a successful edit (mission-15/C7's fix
   * for the vanishing-task bug) — carrying the just-saved `dueDate`, since
   * an edit is the one action that can move a task's due date to a day
   * outside the caller's own stale `refreshDay` target. Mark-complete/
   * uncomplete never move the due date, so they call this with no
   * argument and the caller's existing single-day refresh is still
   * correct for them. */
  onChanged: (updated?: { dueDate: Date | null; deadline: Date | null }) => void;
  /** Mission 74: called after a successful mark-complete instead of
   * `onChanged`. The parent closes the sheet, refreshes and shows the
   * "Task completed, Undo" bar. */
  onCompleted: () => void;
  /** Called after a successful delete — the parent closes this sheet AND
   * refreshes, same split EventDetailSheet's onDeleted/onClose make. */
  onDeleted: () => void;
}) {
  const [view, setView] = useState<"main" | "menu" | "edit">("main");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Local echo of the task, updated optimistically after each successful
  // action — `task` itself is a snapshot the parent captured when the
  // sheet was opened (CalendarViews.tsx's `selectedTask` state), and
  // won't pick up page.tsx's freshly-refetched array on its own the way a
  // remounted component would. Same shape as TaskForm's `isEdit` pattern:
  // starts from the prop, then only ever moves in response to a
  // confirmed server write, never guessed.
  const [current, setCurrent] = useState(task);

  useEffect(() => {
    function handleKeyDown(keyboardEvent: KeyboardEvent) {
      if (keyboardEvent.key !== "Escape") return;
      if (view !== "main") setView("main");
      else onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, view]);

  // mission-16/C10 — the roster TaskForm's picker actually renders. Starts
  // from the page's own `people` (near-today, window-scoped) and appends
  // any of THIS task's assignees it's missing — which only happens for a
  // task ScheduleView loaded from far outside that window (see `people`'s
  // own doc comment above). Household scale (single digits of people, at
  // most a handful of task assignees), so a plain filter beats reaching
  // for useMemo here.
  const editorRoster =
    current.people.length === 0
      ? people
      : [...people, ...current.people.filter((person) => !people.some((r) => r.userId === person.userId))];

  const completed = current.completedAt !== null;
  // Per the permission model (D3, actions/tasks.ts's own header comment):
  // a manager or the Tablet can complete anything; anyone else only a task
  // they're genuinely a person on. This button's un-complete is parents only;
  // a kid's or the Tablet's own Undo is the bar's, within 60 seconds
  // (mission 74, taskUndoRules.ts). Both booleans decide only what's DRAWN;
  // the actions' own guards are the real gate.
  const canComplete = mayCompleteTask({ canManage, isMine: current.isMine, isTablet });
  const canUncomplete = canManage;

  // mission-16/C1: flip first, call the action, revert on refusal — the
  // DESIGN.md carve-out added the same day (search "reversible state flip")
  // is what makes this the right call here and the WRONG call for
  // handleDelete just below, which is deliberately untouched. Completing a
  // task is cheap to show and cheap to undo, so a refusal reading as "that
  // didn't take" (the flip snaps back) is honest; a one-shot destructive
  // verb reappearing after "vanishing" would read as the app losing and
  // then finding the row, which is why Delete still waits on the server.
  // `previous` is captured from `current` (not recomputed) so the revert on
  // failure restores EXACTLY the value the user was looking at before the
  // tap — not a fresh "null"/"now" guess that could differ from it.
  function handleComplete() {
    setError(null);
    const previous = current.completedAt;
    setCurrent((prev) => ({ ...prev, completedAt: new Date() }));
    startTransition(async () => {
      const result = await completeTask(current.id);
      if (result.error) {
        setCurrent((prev) => ({ ...prev, completedAt: previous }));
        setError(result.error);
        return;
      }
      onCompleted();
    });
  }

  function handleUncomplete() {
    setError(null);
    const previous = current.completedAt;
    setCurrent((prev) => ({ ...prev, completedAt: null }));
    startTransition(async () => {
      const result = await uncompleteTask(current.id);
      if (result.error) {
        setCurrent((prev) => ({ ...prev, completedAt: previous }));
        setError(result.error);
        return;
      }
      onChanged();
    });
  }

  function handleDelete() {
    setError(null);
    startTransition(async () => {
      const result = await deleteTask(current.id);
      if (result.error) {
        setError(result.error);
        return;
      }
      onDeleted();
    });
  }

  const dayLine = (day: Date) => formatDayLabel(allDayInstantToLocalDay(day));

  const headerText = view === "edit" ? "Edit task" : current.title;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center">
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={current.title}
        className="relative flex max-h-[85vh] w-full flex-col overflow-y-auto rounded-t-2xl bg-surface p-4 shadow-lg md:max-w-md md:rounded-2xl"
        style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
      >
        <div className="mb-2 flex items-center justify-between">
          {view === "main" ? (
            <h2 className="min-w-0 break-words text-lg font-semibold">{headerText}</h2>
          ) : (
            <button
              type="button"
              onClick={() => setView("main")}
              className="-ml-1 flex min-h-11 items-center gap-1 text-lg font-semibold"
            >
              <ChevronLeft aria-hidden="true" size={20} />
              {headerText}
            </button>
          )}
          <div className="flex shrink-0 items-center gap-1">
            {view === "main" && canManage && (
              <button
                type="button"
                onClick={() => setView("menu")}
                aria-label="More actions"
                className="flex h-11 w-11 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2"
              >
                <MoreVertical aria-hidden="true" size={18} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-11 w-11 items-center justify-center rounded-lg text-xl text-muted transition-colors hover:bg-surface-2"
            >
              ×
            </button>
          </div>
        </div>

        {view === "menu" ? (
          <div className="flex flex-col gap-4">
            {error && (
              <p role="alert" className="rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
                {error}
              </p>
            )}
            {current.deleteBlockedMessage ? (
              <p className="rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
                {current.deleteBlockedMessage}
              </p>
            ) : (
              <button
                type="button"
                onClick={handleDelete}
                disabled={pending}
                className="flex min-h-14 items-center gap-3 rounded-xl px-3 text-left text-base font-medium text-danger transition-colors active:bg-surface-2 disabled:opacity-50"
              >
                <Trash2 aria-hidden="true" size={18} />
                {pending ? "Deleting…" : "Delete"}
              </button>
            )}
          </div>
        ) : view === "edit" ? (
          <TaskForm
            people={editorRoster}
            defaultValues={{
              id: current.id,
              title: current.title,
              details: current.details ?? "",
              dueDate: current.dueDate,
              deadline: current.deadline,
              userIds: current.people.map((person) => person.userId),
            }}
            onSaved={(updated) => {
              setCurrent((prev) => ({ ...prev, ...updated }));
              setView("main");
              onChanged({ dueDate: updated.dueDate, deadline: updated.deadline });
            }}
          />
        ) : (
          <>
            <div className="mb-4 text-sm text-muted">
              {current.dueDate && <p>{taskDoItOnLine(dayLine(current.dueDate))}</p>}
              {current.deadline && <p>{taskDeadlineLine(dayLine(current.deadline))}</p>}
              {!current.dueDate && !current.deadline && <p>{TASK_ANYTIME_LABEL}</p>}
            </div>

            {current.people.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-2">
                {current.people.map((person) => (
                  <span
                    key={person.userId}
                    className="flex items-center gap-2 rounded-full bg-surface-2 py-1 pl-1 pr-3"
                  >
                    <AvatarBadge
                      displayName={person.displayName}
                      avatarColor={person.avatarColor}
                      size={28}
                    />
                    <span className="text-sm font-medium">{person.displayName}</span>
                  </span>
                ))}
              </div>
            )}

            {current.details && (
              <p className="mb-4 whitespace-pre-wrap text-sm text-muted">{current.details}</p>
            )}

            {error && (
              <p role="alert" className="mb-4 rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
                {error}
              </p>
            )}

            <div className="flex flex-col gap-3">
              {!completed && canComplete && (
                <button
                  type="button"
                  onClick={handleComplete}
                  disabled={pending}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent text-base font-semibold text-accent-fg transition-opacity active:opacity-80 disabled:opacity-50"
                >
                  <Check aria-hidden="true" size={18} />
                  {pending ? "Saving…" : "Mark complete"}
                </button>
              )}

              {completed && canUncomplete && (
                <button
                  type="button"
                  onClick={handleUncomplete}
                  disabled={pending}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 text-base font-semibold text-fg transition-opacity active:opacity-80 disabled:opacity-50"
                >
                  <RotateCcw aria-hidden="true" size={18} />
                  {pending ? "Saving…" : "Mark not complete"}
                </button>
              )}

              {canManage && (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setView("edit");
                  }}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 text-base font-semibold text-fg transition-opacity active:opacity-80"
                >
                  <Pencil aria-hidden="true" size={18} />
                  Edit
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
