"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import DashboardTile from "./DashboardTile";
import { ListIconCircle } from "./ListIcon";
import { ListsPortal } from "./ListsSplit";
import { NewItemLine } from "./QuickListItemRow";
import { RoundCheck } from "./RoundCheck";
import { TodoRow } from "./TodoRow";
import { UndoBar } from "./UndoBar";
import { addItem, setItemChecked } from "@/app/actions/lists";
import { completeTask, uncompleteTask } from "@/app/actions/tasks";
import { DASHBOARD_WIDGET_WORDS } from "@/lib/dashboardWidgets";
import type { CalendarDate } from "@/lib/householdDate";
import { TEMP_PREFIX, isTempId } from "@/lib/lists/listItemChanges";
import { listColorVar, type ListColor, type ListIcon } from "@/lib/lists/listLook";
import { takeRows, todoTileRows } from "@/lib/lists/listsTile";
import type { TodoGroupKey } from "@/lib/lists/todoGroups";
import { LISTS_WIDGET_WORDS, TODO_GROUP_LABELS, TODO_TITLE } from "@/lib/listVocabulary";
import { mayCompleteTask } from "@/lib/taskUndoRules";
import type { CalendarTaskView } from "@/lib/types";
import { useOptimisticRun } from "@/lib/useOptimisticRun";
import { useTaskDone } from "@/lib/useTaskDone";
import { useUndoBar } from "@/lib/useUndoBar";

/** The Large and Extra large Lists tile: the rows live here because they check off on the tile itself. */

export type TileItem = { id: string; text: string; note: string | null };

/** The tile's icon: a list's icon circle, or the To-do circle (a tick on sage, the look of the Lists home card; its own markup because ListIcon.tsx draws only list icons). */
export function ListsTileIcon({ list }: { list: { color: ListColor; icon: ListIcon } | null }) {
  if (list) return <ListIconCircle icon={list.icon} color={list.color} />;
  return (
    <span
      aria-hidden="true"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-list-ink"
      style={{ background: listColorVar("sage") }}
    >
      <Check aria-hidden="true" size={18} />
    </span>
  );
}

/** Large and Extra large To-do: tasks under their day headings, checked with the same hooks `TodoView` uses. */
export function TodoTilePanel({
  rows,
  groups,
  today,
  canManage,
  isTablet,
}: {
  rows: number;
  groups: { key: TodoGroupKey; tasks: CalendarTaskView[] }[];
  today: CalendarDate;
  canManage: boolean;
  isTablet: boolean;
}) {
  const router = useRouter();
  const { bar, showBar, closeBar } = useUndoBar();
  const serverTasks = useMemo(() => groups.flatMap((group) => group.tasks), [groups]);
  const { applyDone, clearTaskDone, onTaskCompleted, markNotDone } = useTaskDone(serverTasks, {
    showBar,
    closeBar,
    uncomplete: uncompleteTask,
  });
  const refresh = () => router.refresh();
  const { groups: shown, more } = todoTileRows(groups, rows);

  // The tick is drawn first (useTaskDone); run only saves, and on any failure drops the tick and warns.
  const { run } = useOptimisticRun<never>(() => {});
  const fail = (message: string) => showBar({ message, tone: "warn" });

  function check(task: CalendarTaskView) {
    onTaskCompleted(task.id, refresh);
    run(null, () => completeTask(task.id), refresh, (message) => {
      clearTaskDone(task.id);
      fail(message);
    });
  }

  function uncheck(task: CalendarTaskView) {
    clearTaskDone(task.id);
    markNotDone(task.id);
    run(null, () => uncompleteTask(task.id), refresh, (message) => {
      clearTaskDone(task.id);
      fail(message);
    });
  }

  function renderRow(source: CalendarTaskView) {
    const [task] = applyDone([source]);
    const checked = task.completedAt !== null;
    const canCheck = checked ? canManage : mayCompleteTask({ canManage, isMine: task.isMine, isTablet });
    return (
      <TodoRow
        key={task.id}
        task={task}
        today={today}
        checked={checked}
        canCheck={canCheck}
        onToggle={() => (checked ? uncheck(task) : check(task))}
        onOpen={() => router.push("/lists/todo")}
      />
    );
  }

  return (
    <DashboardTile href="/lists/todo" icon={<ListsTileIcon list={null} />} title={TODO_TITLE} shape="panel">
      {shown.length === 0 && <p className="text-sm text-muted">{LISTS_WIDGET_WORDS.todoEmpty}</p>}
      {shown.map((group) => (
        <section key={group.key}>
          <h3
            className={`mb-1 mt-2 px-1 text-xs font-semibold uppercase tracking-wide ${
              group.key === "overdue" ? "text-warn" : "text-muted"
            }`}
          >
            {TODO_GROUP_LABELS[group.key]}
          </h3>
          <ul className="divide-y divide-line">{group.tasks.map(renderRow)}</ul>
        </section>
      ))}
      {more > 0 && <p className="mt-1 px-1 text-sm text-muted">{DASHBOARD_WIDGET_WORDS.moreRows(more)}</p>}
      {bar && (
        <ListsPortal>
          <UndoBar key={bar.id} {...bar} onClose={closeBar} />
        </ListsPortal>
      )}
    </DashboardTile>
  );
}

type Row = TileItem & { checked: boolean };

/**
 * Large and Extra large list: items you tick off at once. A ticked row stays,
 * struck through, until the page next loads (no refresh here: the server list
 * drops it). Extra large ends in the New item line.
 */
export function ListTilePanel({
  rows,
  list,
  items,
  withNewItem,
}: {
  rows: number;
  list: { id: string; name: string; color: ListColor; icon: ListIcon };
  items: TileItem[];
  withNewItem: boolean;
}) {
  const { shown, more } = takeRows(items, rows);
  const [entries, setEntries] = useState<Row[]>(() => shown.map((item) => ({ ...item, checked: false })));
  const [draft, setDraft] = useState("");
  const tempCount = useRef(0);
  const { bar, showBar, closeBar } = useUndoBar();
  const { run } = useOptimisticRun<never>(() => {});
  const fail = (message: string) => showBar({ message, tone: "warn" });
  const left = entries.filter((entry) => !entry.checked).length;
  const href = `/lists/${list.id}`;

  function setChecked(id: string, checked: boolean) {
    setEntries((current) => current.map((entry) => (entry.id === id ? { ...entry, checked } : entry)));
  }

  function toggle(entry: Row) {
    const next = !entry.checked;
    setChecked(entry.id, next);
    run(null, () => setItemChecked(entry.id, next), undefined, (message) => {
      setChecked(entry.id, !next);
      fail(message);
    });
  }

  function submitDraft() {
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    tempCount.current += 1;
    const tempId = `${TEMP_PREFIX}${tempCount.current}`;
    setEntries((current) => [...current, { id: tempId, text, note: null, checked: false }]);
    let realId: string | undefined;
    run(
      null,
      async () => {
        const result = await addItem(list.id, { text });
        realId = result.id;
        return result;
      },
      () => {
        const id = realId;
        if (id) setEntries((current) => current.map((entry) => (entry.id === tempId ? { ...entry, id } : entry)));
      },
      (message) => {
        setEntries((current) => current.filter((entry) => entry.id !== tempId));
        fail(message);
      },
    );
  }

  return (
    <DashboardTile
      href={href}
      icon={<ListsTileIcon list={list} />}
      title={list.name}
      aside={<span className="text-sm text-muted">{LISTS_WIDGET_WORDS.left(left)}</span>}
      shape="panel"
    >
      {entries.length === 0 && <p className="text-sm text-muted">{LISTS_WIDGET_WORDS.listEmpty}</p>}
      <ul className="divide-y divide-line">
        {entries.map((entry) => (
          <li key={entry.id} className={`flex min-h-14 items-center ${isTempId(entry.id) ? "opacity-60" : ""}`}>
            <button
              type="button"
              onClick={() => toggle(entry)}
              disabled={isTempId(entry.id)}
              aria-pressed={entry.checked}
              aria-label={entry.text}
              className="flex h-12 w-12 shrink-0 items-center justify-center"
            >
              <RoundCheck checked={entry.checked} color={list.color} />
            </button>
            <Link href={href} className="flex min-h-14 min-w-0 flex-1 flex-col justify-center py-2 pr-1 text-left">
              <span className={`block break-words text-base ${entry.checked ? "text-muted line-through" : ""}`}>{entry.text}</span>
              {entry.note && <span className="block break-words text-sm text-muted">{entry.note}</span>}
            </Link>
          </li>
        ))}
        {withNewItem && <NewItemLine draft={draft} onDraft={setDraft} onSubmit={submitDraft} />}
      </ul>
      {more > 0 && <p className="mt-1 px-1 text-sm text-muted">{DASHBOARD_WIDGET_WORDS.moreRows(more)}</p>}
      {bar && (
        <ListsPortal>
          <UndoBar key={bar.id} {...bar} onClose={closeBar} />
        </ListsPortal>
      )}
    </DashboardTile>
  );
}
