import { ListChecks } from "lucide-react";
import DashboardTile from "./DashboardTile";
import { HabitIcon } from "./HabitIcon";
import { ProgressBar } from "./ProgressBar";
import type { HabitRowView } from "@/lib/habitsRead";
import { doneCount, habitBarLabel, habitFill } from "@/lib/habitsDashboard";
import { DASHBOARD_WIDGETS, DASHBOARD_WIDGET_WORDS } from "@/lib/dashboardWidgets";
import { HABIT_WIDGET_WORDS, HABITS_TILE_NOTHING_DUE } from "@/lib/habitVocabulary";

/** How many bars each place draws (decisions 285, 288): Medium 3, Large 6, Extra large's grid up to 12. */
const BAR_COUNTS = { bars: { m: 3, l: 6 }, barsGrid: { xl: 12 } } as const;

/**
 * The Habits widget's bar styles: "Bars" at Medium and Large, "Bars grid" at
 * Extra large (decision 288: 2 columns, 3 from a 40rem container). Each habit
 * is its icon, name, a small status text and a bar filled by this period's
 * progress (decision 286). Read only (decision 285): the tile's header opens
 * Habits, no bar is a button, so this stays a plain server component.
 */
export default function HabitBarsTile({ style, size, rows }: { style: "bars" | "barsGrid"; size: "m" | "l" | "xl"; rows: HabitRowView[] }) {
  const counts: Record<string, number> = BAR_COUNTS[style];
  const shown = rows.slice(0, counts[size] ?? 3);
  const hidden = rows.length - shown.length;
  const grid = style === "barsGrid";
  return (
    <DashboardTile
      shape="panel"
      href="/habits"
      icon={<ListChecks aria-hidden="true" size={20} className="text-muted" />}
      title={DASHBOARD_WIDGETS.habits.label}
      aside={
        grid ? <span className="text-sm text-muted">{HABIT_WIDGET_WORDS.doneOfTodayGrid(doneCount(shown), shown.length)}</span> : undefined
      }
    >
      {shown.length === 0 && <p className="text-sm text-muted">{HABITS_TILE_NOTHING_DUE}</p>}
      {shown.length > 0 && (
        <div className="@container">
          <ul className={grid ? "grid grid-cols-2 gap-x-4 gap-y-3 @min-[40rem]:grid-cols-3" : "flex flex-col gap-3"}>
            {shown.map((row) => {
              const label = habitBarLabel(row);
              return (
                <li key={row.id} className="flex min-w-0 flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="shrink-0 text-muted">
                      <HabitIcon name={row.icon} kind={row.kind} size={18} />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{row.title}</span>
                    <span className="shrink-0 text-sm tabular-nums text-muted">{label}</span>
                  </div>
                  <ProgressBar fraction={habitFill(row)} label={`${row.title}, ${label}`} size="thick" />
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {hidden > 0 && <p className="mt-2 text-sm text-muted">{DASHBOARD_WIDGET_WORDS.moreRows(hidden)}</p>}
    </DashboardTile>
  );
}
