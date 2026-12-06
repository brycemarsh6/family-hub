import { Hourglass } from "lucide-react";
import DashboardTile from "./DashboardTile";
import { DASHBOARD_WIDGETS, DASHBOARD_WIDGET_WORDS, KITCHEN_WIDGET_WORDS as WORDS } from "@/lib/dashboardWidgets";
import type { WidgetSize } from "@/lib/dashboardWidgets";
import type { Urgency } from "@/lib/expiring";
import type { ExpiringWidgetData, ExpiringWidgetRow } from "@/lib/dashboardLoaders";

/**
 * The dashboard's Expiring widget (decision 302): Small the count and the top
 * two, Large the list grouped by urgency. The whole card is one link to the
 * Expiring page; "Log leftovers", "Used it" and the steppers stay there, so
 * nothing inside is a button. "~" marks a guessed date, as on that page.
 */

/** The pill colors by urgency; the same three pairs ExpiringRow.tsx uses on the Expiring page. */
const PILL_STYLE: Record<Urgency, string> = {
  now: "bg-danger-soft text-danger",
  week: "bg-warn-soft text-warn",
  later: "bg-surface-2 text-muted-strong",
};

const GROUPS: { urgency: Urgency; label: string }[] = [
  { urgency: "now", label: WORDS.groupNow },
  { urgency: "week", label: WORDS.groupWeek },
  { urgency: "later", label: WORDS.groupLater },
];

function pillText(row: ExpiringWidgetRow): string {
  const text =
    row.daysLeft < 0 ? WORDS.pillOverdue : row.daysLeft === 0 ? WORDS.pillToday : row.daysLeft === 1 ? WORDS.pillTomorrow : WORDS.pillDays(row.daysLeft);
  return row.isEstimate ? `~${text}` : text;
}

/** Small: the name takes the full width (truncated) with its pill under it, so real names are not cut to a few letters. */
function StackedRow({ row }: { row: ExpiringWidgetRow }) {
  return (
    <div className="flex min-w-0 flex-col items-start gap-0.5 text-sm">
      <span className="w-full truncate">{row.name}</span>
      <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${PILL_STYLE[row.urgency]}`}>{pillText(row)}</span>
    </div>
  );
}

function Row({ row }: { row: ExpiringWidgetRow }) {
  return (
    <div className="flex min-h-6 items-center gap-2 text-sm">
      <span className="min-w-0 flex-1 truncate">{row.name}</span>
      <span className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${PILL_STYLE[row.urgency]}`}>{pillText(row)}</span>
    </div>
  );
}

export default function KitchenExpiringTile({ size, data }: { size: WidgetSize; data: ExpiringWidgetData }) {
  const icon = <Hourglass aria-hidden="true" size={20} className="text-muted" />;
  const title = DASHBOARD_WIDGETS.expiring.label;
  const empty = <p className="text-sm text-muted">{WORDS.expiringNothing}</p>;

  if (size === "l") {
    return (
      <DashboardTile href="/kitchen/expiring" icon={icon} title={title} badge={data.eatNow > 0 ? WORDS.eatNowBadge(data.eatNow) : undefined}>
        {data.rows.length === 0 ? (
          empty
        ) : (
          <div className="flex flex-col gap-0.5">
            {GROUPS.map(({ urgency, label }) => {
              const rows = data.rows.filter((row) => row.urgency === urgency);
              if (rows.length === 0) return null;
              return (
                <div key={urgency} className="flex flex-col gap-0.5">
                  <p className="pt-1 text-xs font-semibold text-muted">{label}</p>
                  {rows.map((row) => (
                    <Row key={row.id} row={row} />
                  ))}
                </div>
              );
            })}
            {data.count > data.rows.length && <p className="pt-1 text-sm text-muted">{DASHBOARD_WIDGET_WORDS.moreRows(data.count - data.rows.length)}</p>}
          </div>
        )}
      </DashboardTile>
    );
  }

  return (
    <DashboardTile href="/kitchen/expiring" icon={icon} title={title}>
      {data.count === 0 ? (
        empty
      ) : (
        <div className="flex flex-col gap-1">
          <p className="text-xl font-bold leading-tight tabular-nums">
            {data.count} {WORDS.expiringSoon}
          </p>
          {data.rows.slice(0, 2).map((row) => (
            <StackedRow key={row.id} row={row} />
          ))}
        </div>
      )}
    </DashboardTile>
  );
}
