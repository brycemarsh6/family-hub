"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import DashboardTile from "./DashboardTile";
import { ListIconCircle, TodoIconCircle } from "./ListIcon";
import { ListsPortal } from "./ListsSplit";
import { NewItemLine } from "./QuickListItemRow";
import { RoundCheck } from "./RoundCheck";
import { TodoRow } from "./TodoRow";
import { UndoBar } from "./UndoBar";
import { addItem, setItemChecked } from "@/app/actions/lists";
import { completeTask, uncompleteTask } from "@/app/actions/tasks";
import { DASHBOARD_WIDGET_WORDS } from "@/lib/dashboardWidgets";
import type { CalendarDate } from "@/lib/householdDate";
import {
  NO_TILE_SETS,
  TEMP_PREFIX,
  applyItemChange,
  holdTileItems,
  isTempId,
  settleTileSets,
  tileItemsLeft,
  trackTileChange,
  type ItemChange,
  type TileSets,
} from "@/lib/lists/listItemChanges";
import type { ListIcon, ListColor } from "@/lib/lists/listLook";
import { holdTodoRows, type HeldTask, type ListChoice } from "@/lib/lists/listsTile";
import type { TodoGroupKey } from "@/lib/lists/todoGroups";
import { LISTS_WIDGET_WORDS, TODO_GROUP_LABELS, TODO_TITLE } from "@/lib/listVocabulary";
import { mayCompleteTask } from "@/lib/taskUndoRules";
import type { CalendarTaskView } from "@/lib/types";
import { useOptimisticRun } from "@/lib/useOptimisticRun";
import { useTaskDone } from "@/lib/useTaskDone";
import { useUndoBar } from "@/lib/useUndoBar";

/** The Large and Extra large Lists tile: the rows live here because they check off on the tile itself. */

export type TileItem = { id: string; text: string; note: string | null };

/** The tile's icon: a list's icon circle, or the To-do circle. */
export function ListsTileIcon({ list }: { list: { color: ListColor; icon: ListIcon } | null }) {
  return list ? <ListIconCircle icon={list.icon} color={list.color} /> : <TodoIconCircle />;
}

/**
 * Large and Extra large To-do: tasks under their day headings, checked with the
 * same hooks `TodoView` uses. A task ticked here stays, struck through, when the
 * server's answer no longer lists it (held, drawn from `done`) until the page next loads.
 */
export function TodoTilePanel({
  rows,
  groups,
  done,
  today,
  canManage,
  isTablet,
}: {
  rows: number;
  groups: { key: TodoGroupKey; tasks: CalendarTaskView[] }[];
  /** The To-do screen's recently finished tasks: where a held row's fresh data comes from. */
  done: CalendarTaskView[];
  today: CalendarDate;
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
  const [held, setHeld] = useState<HeldTask[]>([]);
  const refresh = () => router.refresh();
  const { groups: shown, more } = holdTodoRows(groups, done, held, rows);

  // The tick is drawn first (useTaskDone); run only saves, and on any failure drops the tick and warns.
  const { run } = useOptimisticRun<never>(() => {});
  const fail = (message: string) => showBar({ message, tone: "warn" });

  function check(task: CalendarTaskView, key: TodoGroupKey, index: number) {
    setHeld((current) => [...current.filter((hold) => hold.id !== task.id), { id: task.id, key, index }]);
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

  function renderRow(source: CalendarTaskView, key: TodoGroupKey, index: number) {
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
        onToggle={() => (checked ? uncheck(task) : check(task, key, index))}
        onOpen={() => router.push("/lists/todo")}
      />
    );
  }

  return (
    <DashboardTile href="/lists/todo" icon={<ListsTileIcon list={null} />} title={TODO_TITLE} shape="panel">
      {shown.length === 0 && <p className="text-sm text-muted">{LISTS_WIDGET_WORDS.todoEmpty}</p>}
      <div className="@container">
        <div className="@min-[40rem]:grid @min-[40rem]:grid-cols-2 @min-[40rem]:gap-x-6">
          {shown.map((group) => (
            <section key={group.key}>
              <h3
                className={`mb-1 mt-2 px-1 text-xs font-semibold uppercase tracking-wide ${
                  group.key === "overdue" ? "text-warn" : "text-muted"
                }`}
              >
                {TODO_GROUP_LABELS[group.key]}
              </h3>
              <ul className="divide-y divide-line">{group.tasks.map((task, index) => renderRow(task, group.key, index))}</ul>
            </section>
          ))}
        </div>
      </div>
      {more > 0 && <p className="mt-1 px-1 text-sm text-muted">{DASHBOARD_WIDGET_WORDS.moreRows(more)}</p>}
      {bar && (
        <ListsPortal>
          <UndoBar key={bar.id} {...bar} onClose={closeBar} />
        </ListsPortal>
      )}
    </DashboardTile>
  );
}

/** A wide (Extra large) tile lays rows in two columns, each row keeping about its phone width; narrower tiles stay one column. */
const TWO_COLUMNS =
  "divide-y divide-line @min-[40rem]:grid @min-[40rem]:grid-cols-2 @min-[40rem]:gap-x-6 @min-[40rem]:divide-y-0 @min-[40rem]:[&>li]:border-b @min-[40rem]:[&>li]:border-line";

/** A row on the list tile: `checkedAt` is a stand-in `new Date()` while a tick is held here. */
type Row = TileItem & { checkedAt: Date | null };
type TileState = { rows: Row[]; more: number; sets: TileSets; server: Row[] };

/**
 * Large and Extra large list: items you tick off at once. A ticked row stays,
 * struck through, until the page next loads: every action here revalidates, so
 * fresh `items` arrive without it, and `holdTileItems` puts it back. The panel
 * is keyed by the list alone, so it never remounts: the New item draft and the
 * input's focus survive an add's answer. Extra large ends in the New item line.
 */
export function ListTilePanel({
  rows,
  list,
  items,
  withNewItem,
}: {
  rows: number;
  list: ListChoice;
  items: TileItem[];
  withNewItem: boolean;
}) {
  const serverOpen = useMemo<Row[]>(() => items.map((item) => ({ ...item, checkedAt: null })), [items]);
  // `sets.added` is the ids of rows added here (temp, then real): they stay until the page reloads. `sets.untickedHere` keeps an unticked row in place until the server lists it. `server` is the latest open items, so a late answer holds against fresh data.
  const [shown, setShown] = useState<TileState>(() => ({ ...holdTileItems<Row>([], serverOpen, rows), sets: NO_TILE_SETS, server: serverOpen }));
  const [seenItems, setSeenItems] = useState(items);
  if (seenItems !== items) {
    setSeenItems(items);
    setShown({ ...holdTileItems(shown.rows, serverOpen, rows, shown.sets), sets: settleTileSets(shown.sets, serverOpen), server: serverOpen });
  }
  const entries = shown.rows;
  const more = shown.more;
  const [draft, setDraft] = useState("");
  const tempCount = useRef(0);
  const { bar, showBar, closeBar } = useUndoBar();
  const { run } = useOptimisticRun<never>(() => {});
  const fail = (message: string) => showBar({ message, tone: "warn" });
  const left = tileItemsLeft(entries, serverOpen, shown.sets);
  const href = `/lists/${list.id}`;

  function change(next: ItemChange<Row>) {
    setShown((current) => {
      const sets = trackTileChange(current.sets, next);
      return { ...holdTileItems(applyItemChange(current.rows, next), current.server, rows, sets), sets, server: current.server };
    });
  }

  function toggle(entry: Row) {
    const ticked = entry.checkedAt === null;
    change({ type: "toggle", id: entry.id, checkedAt: ticked ? new Date() : null });
    run(null, () => setItemChecked(entry.id, ticked), undefined, (message) => {
      change({ type: "toggle", id: entry.id, checkedAt: ticked ? null : entry.checkedAt });
      fail(message);
    });
  }

  function submitDraft() {
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    tempCount.current += 1;
    const tempId = `${TEMP_PREFIX}${tempCount.current}`;
    change({ type: "add", item: { id: tempId, text, note: null, checkedAt: null } });
    let realId: string | undefined;
    run(
      null,
      async () => {
        const result = await addItem(list.id, { text });
        realId = result.id;
        return result;
      },
      () => {
        if (realId) change({ type: "confirm", tempId, id: realId });
      },
      (message) => {
        change({ type: "delete", id: tempId });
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
      <div className="@container">
        <ul className={TWO_COLUMNS}>
          {entries.map((entry) => {
            const checked = entry.checkedAt !== null;
            return (
              <li key={entry.id} className={`flex min-h-14 items-center ${isTempId(entry.id) ? "opacity-60" : ""}`}>
                <button
                  type="button"
                  onClick={() => toggle(entry)}
                  disabled={isTempId(entry.id)}
                  aria-pressed={checked}
                  aria-label={entry.text}
                  className="flex h-12 w-12 shrink-0 items-center justify-center"
                >
                  <RoundCheck checked={checked} color={list.color} />
                </button>
                <Link href={href} className="flex min-h-14 min-w-0 flex-1 flex-col justify-center py-2 pr-1 text-left">
                  <span className={`block break-words text-base ${checked ? "text-muted line-through" : ""}`}>{entry.text}</span>
                  {entry.note && <span className="block break-words text-sm text-muted">{entry.note}</span>}
                </Link>
              </li>
            );
          })}
          {withNewItem && <NewItemLine draft={draft} onDraft={setDraft} onSubmit={submitDraft} />}
        </ul>
      </div>
      {more > 0 && <p className="mt-1 px-1 text-sm text-muted">{DASHBOARD_WIDGET_WORDS.moreRows(more)}</p>}
      {bar && (
        <ListsPortal>
          <UndoBar key={bar.id} {...bar} onClose={closeBar} />
        </ListsPortal>
      )}
    </DashboardTile>
  );
}
