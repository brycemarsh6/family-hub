import { ListChecks } from "lucide-react";
import DashboardTile from "./DashboardTile";
import { HabitDayCell } from "./HabitDayCell";
import { HabitPicture } from "./HabitPicture";
import type { HabitReport, ReportWeekRow } from "@/lib/habitsReport";
import { HABIT_STYLE_ROWS } from "@/lib/habitsDashboard";
import { TRACKING_WEEKDAYS } from "@/lib/householdDate";
import { WEEKDAY_LETTERS } from "@/lib/mealPlanDates";
import { DASHBOARD_WIDGETS, DASHBOARD_WIDGET_WORDS } from "@/lib/dashboardWidgets";
import { HABIT_WIDGET_WORDS, REPORT_LABELS } from "@/lib/habitVocabulary";

/** The seven day cells, Monday first; the weekday letters above use the same box so each letter sits over its day. Sized in rem so Text size grows both. */
const DAYS = "grid w-44 shrink-0 grid-cols-7 gap-0.5";
/** The icon column's width (the 18px icon), repeated by the letter row's spacer so the letters line up. */
const ICON_COLUMN = "w-[1.125rem] shrink-0";

/** The Monday-first letter row over one column of rows; `full` adds the count column's spacer. */
function LetterRow({ full }: { full: boolean }) {
  return (
    <div aria-hidden="true" className="flex items-center gap-2">
      <span className={ICON_COLUMN} />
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
  );
}

/** One column of habit rows: icon, name, the Report's count (Week report only) and seven day cells. */
function WeekRows({ rows, report, full }: { rows: ReportWeekRow[]; report: HabitReport; full: boolean }) {
  return (
    <div className="min-w-0">
      <LetterRow full={full} />
      <ul className="flex flex-col">
        {rows.map((row) => (
          <li key={row.id} className="flex min-h-9 items-center gap-2 py-0.5">
            <span className="shrink-0 text-muted">
              <HabitPicture picture={row.picture} title={row.title} icon={row.icon} kind={row.kind} size={18} />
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
  );
}

/**
 * The Habits widget's week styles (the Report's own week, Monday to Sunday):
 * "Week" lists up to six habits with their seven days, "Week report" up to
 * eight with the Report's count text and a perfect-days line. `report` is the
 * Report's week view for the viewer (`loadHabitReport`) and `rows` are its
 * habit rows, already in the person's picked order (the page applies the
 * picks). Read only (decision 285): the header opens the Report, and a cell
 * never toggles. A Week report is one column; from a 64rem-wide tile it is two
 * (decision 290), the first half down the left, each with its own letter row.
 * Without room (under a 40rem container) the count column hides.
 */
export default function HabitWeekTile({ style, report, rows }: { style: "week" | "weekReport"; report: HabitReport; rows: ReportWeekRow[] }) {
  const full = style === "weekReport";
  const shown = rows.slice(0, full ? HABIT_STYLE_ROWS.weekReport : HABIT_STYLE_ROWS.week);
  const hidden = rows.length - shown.length;
  // Two columns from a wide tile: the odd extra row stays on the left.
  const left = shown.slice(0, Math.ceil(shown.length / 2));
  const right = shown.slice(left.length);
  return (
    <DashboardTile
      shape="panel"
      href="/habits/report"
      icon={<ListChecks aria-hidden="true" size={20} className="text-muted" />}
      title={full ? HABIT_WIDGET_WORDS.reportTitle : DASHBOARD_WIDGETS.habits.label}
      aside={<span className="text-sm text-muted">{report.pager.title}</span>}
    >
      {full && <p className="mb-2 text-sm text-muted">{HABIT_WIDGET_WORDS.perfectDays(report.perfectDays ?? 0)}</p>}
      {shown.length === 0 && <p className="text-sm text-muted">{REPORT_LABELS.emptyTitle}</p>}
      {shown.length > 0 && !full && (
        <div className="@container">
          <WeekRows rows={shown} report={report} full={false} />
        </div>
      )}
      {shown.length > 0 && full && (
        <div className="@container">
          <div className="@min-[64rem]:hidden">
            <WeekRows rows={shown} report={report} full />
          </div>
          <div className="hidden gap-x-6 @min-[64rem]:grid @min-[64rem]:grid-cols-2">
            <WeekRows rows={left} report={report} full />
            {right.length > 0 && <WeekRows rows={right} report={report} full />}
          </div>
        </div>
      )}
      {hidden > 0 && <p className="mt-2 text-sm text-muted">{DASHBOARD_WIDGET_WORDS.moreRows(hidden)}</p>}
    </DashboardTile>
  );
}
