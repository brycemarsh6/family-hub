import DashboardTile from "./DashboardTile";
import { ListsTileIcon, ListTilePanel, TodoTilePanel, type TileItem } from "./ListsWidgetRows";
import { RoundCheck } from "./RoundCheck";
import { DASHBOARD_WIDGET_WORDS, type WidgetSize } from "@/lib/dashboardWidgets";
import type { CalendarDate } from "@/lib/householdDate";
import type { ListColor, ListIcon } from "@/lib/lists/listLook";
import { LISTS_TILE_ROWS, showsNewItemLine, takeRows, todoTileCounts, todoTileRows } from "@/lib/lists/listsTile";
import type { TodoGroupKey } from "@/lib/lists/todoGroups";
import { LISTS_WIDGET_WORDS, TODO_TITLE, openCountLabel } from "@/lib/listVocabulary";
import type { CalendarTaskView } from "@/lib/types";

/** The list a tile shows, or null for To-do. Only these fields cross to the browser (never privacy). */
export type ListsTileList = { id: string; name: string; color: ListColor; icon: ListIcon; itemsLeft: number };

type Props = {
  size: WidgetSize;
  /** The resolved list, or null for To-do. */
  list: ListsTileList | null;
  /** To-do only: today and the open tasks in group order. */
  today: CalendarDate | null;
  groups: { key: TodoGroupKey; tasks: CalendarTaskView[] }[];
  /** A list only: its open items. */
  items: TileItem[];
  canManage: boolean;
  isTablet: boolean;
};

/**
 * The Lists dashboard widget (Quick Lists L4): To-do or one list. Small is a
 * count and Medium a read-only peek (the whole tile opens the list); Large and
 * Extra large have rows you check off right here (ListsWidgetRows.tsx).
 */
export default function ListsWidgetTile({ size, list, today, groups, items, canManage, isTablet }: Props) {
  const title = list?.name ?? TODO_TITLE;
  const href = list ? `/lists/${list.id}` : "/lists/todo";
  const icon = <ListsTileIcon list={list} />;

  if (size === "l" || size === "xl") {
    const rows = size === "xl" ? LISTS_TILE_ROWS.xl : LISTS_TILE_ROWS.l;
    if (list) {
      // Keyed by what the server sent, so a fresh read replaces any ticks kept on screen.
      return (
        <ListTilePanel key={items.map((item) => item.id).join(",")} rows={rows} list={list} items={items} withNewItem={showsNewItemLine(list.id, size)} />
      );
    }
    if (!today) return null;
    return <TodoTilePanel rows={rows} groups={groups} today={today} canManage={canManage} isTablet={isTablet} />;
  }

  const counts = todoTileCounts(groups);
  const count = list ? list.itemsLeft : counts.open;

  if (size === "s") {
    return (
      <DashboardTile href={href} icon={icon} title={title}>
        {/* The link's name reads title and count once; the drawn count is hidden from screen readers. */}
        <span className="sr-only">{list ? LISTS_WIDGET_WORDS.left(count) : openCountLabel(count)}</span>
        <p aria-hidden="true" className="text-3xl font-bold tabular-nums">
          {count}
        </p>
        {count === 0 && <p className="text-sm text-muted">{list ? LISTS_WIDGET_WORDS.listEmpty : LISTS_WIDGET_WORDS.todoEmpty}</p>}
        {list && count > 0 && (
          <p aria-hidden="true" className="text-sm text-muted">
            {LISTS_WIDGET_WORDS.left(count)}
          </p>
        )}
        {!list && counts.overdue > 0 && <p className="text-sm text-warn">{LISTS_WIDGET_WORDS.overdue(counts.overdue)}</p>}
      </DashboardTile>
    );
  }

  // Medium: the first rows, drawn but not tappable (the tile is the link).
  const { shown: peek, more } = list
    ? takeRows(items.map((item) => ({ id: item.id, text: item.text })), LISTS_TILE_ROWS.m)
    : (() => {
        const kept = todoTileRows(groups, LISTS_TILE_ROWS.m);
        return { shown: kept.groups.flatMap((group) => group.tasks.map((task) => ({ id: task.id, text: task.title }))), more: kept.more };
      })();
  return (
    <DashboardTile href={href} icon={icon} title={title}>
      {peek.length === 0 ? (
        <p className="text-sm text-muted">{list ? LISTS_WIDGET_WORDS.listEmpty : LISTS_WIDGET_WORDS.todoEmpty}</p>
      ) : (
        <ul className="space-y-2">
          {peek.map((row) => (
            <li key={row.id} className="flex items-center gap-3">
              <RoundCheck color={list?.color ?? "sage"} />
              <span className="min-w-0 flex-1 truncate text-base">{row.text}</span>
            </li>
          ))}
        </ul>
      )}
      {more > 0 && <p className="mt-2 text-sm text-muted">{DASHBOARD_WIDGET_WORDS.moreRows(more)}</p>}
    </DashboardTile>
  );
}
