import { ListChecks } from "lucide-react";
import DashboardTile from "./DashboardTile";
import { HabitDayCell } from "./HabitDayCell";
import { HabitIcon } from "./HabitIcon";
import type { HabitReport, ReportWeekRow } from "@/lib/habitsReport";
import { TRACKING_WEEKDAYS } from "@/lib/householdDate";
import { WEEKDAY_LETTERS } from "@/lib/mealPlanDates";
import { DASHBOARD_WIDGETS, DASHBOARD_WIDGET_WORDS } from "@/lib/dashboardWidgets";
import { HABIT_WIDGET_WORDS, REPORT_LABELS } from "@/lib/habitVocabulary";

/** How many habits each style draws: Week (Large) 6, Week report (Extra large) 8. */
const ROW_COUNTS = { week: 6, weekReport: 8 } as const;
/** The seven day cells, Monday first; the weekday letters above use the same box so each letter sits over its day. */
const DAYS = "grid w-44 shrink-0 grid-cols-7 gap-0.5";

/**
 * The Habits widget's week styles (the Report's own week, Monday to Sunday):
 * "Week" lists up to six habits with their seven days, "Week report" up to
 * eight with the Report's count text and a perfect-days line. `report` is the
 * Report's week view for the viewer (`loadHabitReport`), so these cells and
 * counts are the Report's; `picks` limits it to the picked habits in picked
 * order. Read only (decision 285): the header opens the Report, and a cell
 * never toggles. Without room (under a 40rem container) the count column hides.
 */
export default function HabitWeekTile({ style, report, picks }: { style: "week" | "weekReport"; report: HabitReport; picks: string[] }) {
  const all = (report.sections.find((section) => section.kind === "habit")?.rows ?? []) as ReportWeekRow[];
  const rows = picks.length > 0 ? [...new Set(picks)].flatMap((id) => all.filter((row) => row.id === id)) : all;
  const shown = rows.slice(0, ROW_COUNTS[style]);
  const hidden = rows.length - shown.length;
  const full = style === "weekReport";
  return (
    <DashboardTile
      shape="panel"
      href="/habits/report"
      icon={<ListChecks aria-hidden="true" size={20} className="text-muted" />}
      title={full ? HABIT_WIDGET_WORDS.reportTitle : DASHBOARD_WIDGETS.habits.label}
      aside={full ? undefined : <span className="text-sm text-muted">{report.pager.title}</span>}
    >
      {full && <p className="mb-2 text-sm text-muted">{HABIT_WIDGET_WORDS.perfectDays(report.perfectDays ?? 0)}</p>}
      {shown.length === 0 && <p className="text-sm text-muted">{REPORT_LABELS.emptyTitle}</p>}
      {shown.length > 0 && (
        <div className="@container">
          <div aria-hidden="true" className="flex items-center gap-2">
            <span className="w-[18px] shrink-0" />
            <span className="min-w-0 flex-1" />
            {full && <span className="hidden w-24 shrink-0 @min-[40rem]:block" />}
            <div className={DAYS}>
              {TRACKING_WEEKDAYS.map((weekday, index) => (
                <span key={index} className="text-center text-xs font-semibold text-muted">
                  {WEEKDAY_LETTERS[weekday]}
                </span>
              ))}
            </div>
          </div>
          <ul className="flex flex-col">
            {shown.map((row) => (
              <li key={row.id} className="flex min-h-9 items-center gap-2 py-0.5">
                <span className="shrink-0 text-muted">
                  <HabitIcon name={row.icon} kind={row.kind} size={18} />
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{row.title}</span>
                {full && <span className="hidden w-24 shrink-0 truncate text-right text-sm tabular-nums text-muted @min-[40rem]:block">{row.count}</span>}
                <div className={DAYS}>
                  {row.cells.map((cell) => (
                    <HabitDayCell key={cell.day} cell={cell} today={report.today} compact />
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {hidden > 0 && <p className="mt-2 text-sm text-muted">{DASHBOARD_WIDGET_WORDS.moreRows(hidden)}</p>}
    </DashboardTile>
  );
}
