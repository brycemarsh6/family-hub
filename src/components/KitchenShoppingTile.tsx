"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Check, ShoppingCart } from "lucide-react";
import DashboardTile from "./DashboardTile";
import { toggleGroceryItem } from "@/app/actions/groceries";
import { DASHBOARD_WIDGETS, DASHBOARD_WIDGET_WORDS, KITCHEN_WIDGET_WORDS as WORDS } from "@/lib/dashboardWidgets";
import type { WidgetSize } from "@/lib/dashboardWidgets";
import type { StoreCount } from "@/lib/dashboard";
import type { ToBuyRow } from "@/lib/shoppingRead";

/**
 * The dashboard's Shopping widget (decision 300): Small the count, Medium a
 * chip per store, Large the first rows of the list with a check-off.
 *
 * Large is the one tile with controls inside, so it is a `panel` (only its
 * header is the link). A tap checks the row at once (useOptimistic) and calls
 * the same `toggleGroceryItem` the Shopping page does. The row then stays
 * crossed out, and tapping again un-checks it, until the page reloads: the
 * rows are kept from the first render on purpose, because the action's own
 * refresh would otherwise drop the row (and slide the next one up) under the
 * finger. The count in the badge follows the server once the action returns.
 */

const HREF = "/kitchen/shopping";

const title = DASHBOARD_WIDGETS.grocery.label;
const icon = <ShoppingCart aria-hidden="true" size={20} className="text-muted" />;

function LargeList({ toBuy, list }: { toBuy: number; list: ToBuyRow[] }) {
  // The rows as first drawn (see above), and which of them are checked.
  const [rows] = useState(list);
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
  const [shownChecked, tapChecked] = useOptimistic(checked, (set, id: string) => {
    const next = new Set(set);
    if (!next.delete(id)) next.add(id);
    return next;
  });
  // The count moves by one per tap at once; the server's real count replaces it when the action returns.
  const [shownCount, moveCount] = useOptimistic(toBuy, (count, delta: number) => count + delta);
  const [, startTransition] = useTransition();

  function toggle(id: string) {
    const wasChecked = shownChecked.has(id);
    startTransition(async () => {
      tapChecked(id);
      moveCount(wasChecked ? 1 : -1);
      try {
        await toggleGroceryItem(id);
        setChecked((set) => {
          const next = new Set(set);
          if (!next.delete(id)) next.add(id);
          return next;
        });
      } catch {
        // The call never reached the server: the optimistic tap rolls back by itself when this transition ends.
      }
    });
  }

  const unchecked = rows.filter((row) => !shownChecked.has(row.id)).length;
  const more = Math.max(0, shownCount - unchecked);

  return (
    <DashboardTile shape="panel" href={HREF} icon={icon} title={title} badge={shownCount > 0 ? WORDS.toBuyBadge(shownCount) : undefined}>
      {rows.length === 0 ? (
        <p className="text-sm text-muted">{WORDS.nothingToBuy}</p>
      ) : (
        <div className="flex flex-col">
          {rows.map((row) => {
            const on = shownChecked.has(row.id);
            return (
              <button
                key={row.id}
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => toggle(row.id)}
                className="flex min-h-11 w-full items-center gap-3 border-b border-line text-left text-sm transition-colors last:border-0 active:bg-surface-2"
              >
                <span
                  aria-hidden="true"
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 ${on ? "border-accent bg-accent text-accent-fg" : "border-muted"}`}
                >
                  {on && <Check size={15} strokeWidth={3} />}
                </span>
                <span className={`min-w-0 flex-1 truncate ${on ? "text-muted line-through" : ""}`}>{row.name}</span>
                {row.store && <span className="shrink-0 text-xs text-muted">{row.store}</span>}
              </button>
            );
          })}
          {more > 0 && <p className="pt-1 text-sm text-muted">{DASHBOARD_WIDGET_WORDS.moreRows(more)}</p>}
        </div>
      )}
    </DashboardTile>
  );
}

export default function KitchenShoppingTile({
  size,
  toBuy,
  breakdown,
  list,
}: {
  size: WidgetSize;
  toBuy: number;
  breakdown: StoreCount[];
  list: ToBuyRow[];
}) {
  if (size === "l") return <LargeList toBuy={toBuy} list={list} />;

  if (size === "m") {
    return (
      <DashboardTile href={HREF} icon={icon} title={title} badge={toBuy > 0 ? WORDS.toBuyBadge(toBuy) : undefined}>
        {toBuy === 0 ? (
          <p className="text-sm text-muted">{WORDS.nothingToBuy}</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {breakdown.map((store) => (
              // One chip, never split: a store and its count stay together (the old line let "Amazon 2" break).
              <span key={store.label} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-surface-2 px-3 py-1.5 text-sm font-medium">
                <span>{store.label}</span>
                <b className="tabular-nums text-accent">{store.count}</b>
              </span>
            ))}
          </div>
        )}
      </DashboardTile>
    );
  }

  return (
    <DashboardTile href={HREF} icon={icon} title={title}>
      {toBuy === 0 ? (
        <p className="text-sm text-muted">{WORDS.nothingToBuy}</p>
      ) : (
        <>
          <p className="text-3xl font-bold leading-none tabular-nums">{toBuy}</p>
          <p className="mt-1 text-sm text-muted">{WORDS.toBuy}</p>
        </>
      )}
    </DashboardTile>
  );
}
