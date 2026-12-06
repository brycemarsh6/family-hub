import HabitsTile from "@/components/HabitsTile";
import HabitRingsTile from "@/components/HabitRingsTile";
import HabitBarsTile from "@/components/HabitBarsTile";
import HabitWeekTile from "@/components/HabitWeekTile";
import { widgetStyleOf, type DashboardWidget } from "@/lib/dashboardLayout";
import { picksOf } from "@/lib/dashboardPicks";
import { habitsTileFor, type DashboardHabits } from "@/lib/habitsRead";
import { inPickedOrder } from "@/lib/habitsDashboard";
import type { HabitReport, ReportWeekRow } from "@/lib/habitsReport";
import type { HabitPictureSize } from "@/lib/habits/habitLook";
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
  limit,
  logFor,
  pictureSize,
}: {
  widget: DashboardWidget;
  habitsData: DashboardHabits;
  habitReport: HabitReport | null;
  showStreaks: boolean;
  lateStars: LateStars;
  /** A Medium tile lists three rows and counts the rest (the page decides); undefined lists them all. */
  limit: number | undefined;
  /** Under a face on the tablet: whose habits these are, so a tap checks for them; null on a phone. */
  logFor: string | null;
  /** The shown person's picture size for the list style, already tile-sized (Large drawn as Medium). */
  pictureSize: HabitPictureSize;
}) {
  const picks = picksOf(widget);
  const { tile, todayRows, own, styleRows } = habitsTileFor(habitsData, picks);
  const style = widgetStyleOf(widget);
  // The Week styles need the Report, which the tablet never reads: under a face the widget keeps its tile as the plain list (so a saved layout never loses it).
  if ((style === "week" || style === "weekReport") && habitReport) {
    // The Report's habit rows, in the picked order (picks that no longer exist are dropped by `own`).
    const weekRows = (habitReport.sections.find((section) => section.kind === "habit")?.rows ?? []) as ReportWeekRow[];
    return <HabitWeekTile style={style} report={habitReport} rows={inPickedOrder(weekRows, own)} />;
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
        logFor={logFor}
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
      logFor={logFor}
      pictureSize={pictureSize}
    />
  );
}
