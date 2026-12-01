import HabitsTile from "@/components/HabitsTile";
import HabitRingsTile from "@/components/HabitRingsTile";
import HabitBarsTile from "@/components/HabitBarsTile";
import HabitWeekTile from "@/components/HabitWeekTile";
import { widgetStyleOf, type DashboardWidget } from "@/lib/dashboardLayout";
import { picksOf } from "@/lib/dashboardPicks";
import { habitsTileFor, type DashboardHabits } from "@/lib/habitsRead";
import { HABITS_TILE_DEFAULT_LIMIT } from "@/lib/habitVocabulary";
import { inPickedOrder } from "@/lib/habitsDashboard";
import type { HabitReport, ReportWeekRow } from "@/lib/habitsReport";
import type { LateStars } from "@/lib/rewardVocabulary";

/**
 * One Habits widget, in whichever style it has (moved out of the dashboard
 * page, which was at its line cap). A server component: the page loads the
 * habits once and each widget applies its own picks and style.
 */
export default function HabitsWidgetTile({
  widget,
  habitsData,
  habitReport,
  showStreaks,
  lateStars,
}: {
  widget: DashboardWidget;
  habitsData: DashboardHabits;
  habitReport: HabitReport | null;
  showStreaks: boolean;
  lateStars: LateStars;
}) {
  const picks = picksOf(widget);
  // A Medium Habits tile lists three rows and counts the rest; Large lists them all.
  const limit = widget.size === "m" ? HABITS_TILE_DEFAULT_LIMIT : undefined;
  const { tile, todayRows, own, styleRows } = habitsTileFor(habitsData, picks);
  const style = widgetStyleOf(widget);
  if (style === "week" || style === "weekReport") {
    // The Report's habit rows, in the picked order (picks that no longer exist are dropped by `own`).
    const weekRows = (habitReport?.sections.find((section) => section.kind === "habit")?.rows ?? []) as ReportWeekRow[];
    return habitReport ? <HabitWeekTile style={style} report={habitReport} rows={inPickedOrder(weekRows, own)} /> : null;
  }
  if (style === "ring" || style === "rings") {
    return (
      <HabitRingsTile
        key={picks.join(",")}
        size={widget.size === "s" ? "s" : widget.size === "l" ? "l" : "m"}
        rows={styleRows}
        todayRows={todayRows}
        showStreaks={showStreaks}
        lateStars={lateStars}
      />
    );
  }
  if (style === "bars" || style === "barsGrid") {
    return <HabitBarsTile style={style} size={widget.size === "xl" ? "xl" : widget.size === "l" ? "l" : "m"} rows={styleRows} />;
  }
  return (
    <HabitsTile
      key={picks.join(",")}
      rows={tile.rows}
      todayRows={todayRows}
      label={tile.label}
      empty={tile.empty}
      showStreaks={showStreaks}
      limit={limit}
      lateStars={lateStars}
    />
  );
}
