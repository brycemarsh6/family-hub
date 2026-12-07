import Link from "next/link";
import { Target } from "lucide-react";
import DashboardTile from "./DashboardTile";
import { ProgressBar } from "./ProgressBar";
import { DASHBOARD_WIDGET_WORDS } from "@/lib/dashboardWidgets";
import { GOAL_OWNERSHIP_LABELS, GOALS_WIDGET_WORDS as WORDS } from "@/lib/goalVocabulary";
import type { GoalWidgetView } from "@/lib/goalsWidget";

/**
 * The dashboard's Goals widget at Small and Large (mission 126). Small is one
 * goal as a ring and opens that goal; Large is a list of goals with bars, each
 * row opening its goal and the header opening Goals. Medium is `GoalsTile`,
 * unchanged. Sizes are in rem so Text size grows them.
 */

/**
 * The ring's drawing size in px, the viewBox's units (72px at the default text size); drawn in rem, as
 * are the labels, so Text size grows both together. The hole inside the stroke is 72 - 2 * 7 = 58px
 * wide: "100%" at 16px bold is about 43px (7px a side), "10" over "of 14" about 28px wide at the
 * lines' height from the centre (about 10px a side).
 */
const RING = 72;
const STROKE = 7;

/** The ring: `surface-2` track, accent fill (`warn` when behind), the percent or "N of M" in the middle. */
function GoalRing({ goal }: { goal: GoalWidgetView }) {
  const radius = (RING - STROKE) / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative shrink-0" style={{ width: `${RING / 16}rem`, height: `${RING / 16}rem` }}>
      <svg aria-hidden="true" width="100%" height="100%" viewBox={`0 0 ${RING} ${RING}`} className="absolute inset-0 -rotate-90">
        <circle cx={RING / 2} cy={RING / 2} r={radius} fill="none" strokeWidth={STROKE} className="stroke-surface-2" />
        <circle
          cx={RING / 2}
          cy={RING / 2}
          r={radius}
          fill="none"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - goal.fraction)}
          className={goal.behind ? "stroke-warn" : "stroke-accent"}
        />
      </svg>
      {goal.kind === "week" ? (
        <span className="absolute inset-0 flex flex-col items-center justify-center font-bold tabular-nums leading-tight">
          <span className="text-base">{goal.done}</span>
          <span className="text-xs font-medium text-muted">{WORDS.ofTotal(goal.total)}</span>
        </span>
      ) : (
        <span className="absolute inset-0 flex items-center justify-center text-base font-bold tabular-nums">{goal.percentLabel}</span>
      )}
    </div>
  );
}

function SmallGoal({ goal }: { goal: GoalWidgetView }) {
  return (
    <DashboardTile href={`/plans/goals/${goal.id}`} icon={<Target aria-hidden="true" size={20} className="text-muted" />} title={WORDS.title}>
      <div className="flex flex-col items-center gap-1 text-center">
        <GoalRing goal={goal} />
        <span className="block w-full truncate text-sm font-medium">{goal.title}</span>
        <span className="block w-full truncate text-sm text-muted">
          {goal.behind && (
            <>
              <span className="font-semibold text-warn">{WORDS.behind}</span>
              {" · "}
            </>
          )}
          {goal.kind === "none" ? WORDS.noHabitsShort : goal.detail}
        </span>
      </div>
    </DashboardTile>
  );
}

function LargeRow({ goal }: { goal: GoalWidgetView }) {
  return (
    <Link
      href={`/plans/goals/${goal.id}`}
      className="flex min-h-14 flex-col justify-center gap-1 border-t border-line py-1 first:border-t-0 active:bg-surface-2"
    >
      <span className="flex items-center justify-between gap-2 text-sm">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate font-medium">{goal.title}</span>
          {goal.together && (
            <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">{GOAL_OWNERSHIP_LABELS.together}</span>
          )}
        </span>
        <span className={`shrink-0 whitespace-nowrap tabular-nums ${goal.behind ? "font-semibold text-warn" : "text-muted"}`}>
          {goal.behind && `${WORDS.behind} · `}
          {goal.rowLabel}
        </span>
      </span>
      <ProgressBar fraction={goal.fraction} label={WORDS.barLabel(goal.title)} tone={goal.behind ? "warn" : "accent"} />
    </Link>
  );
}

export default function GoalsWidgetTile({ size, goals, more }: { size: "s" | "l"; goals: GoalWidgetView[]; more: number }) {
  if (size === "s") {
    if (goals.length === 0) {
      return (
        <DashboardTile href="/plans" icon={<Target aria-hidden="true" size={20} className="text-muted" />} title={WORDS.title}>
          <p className="text-sm text-muted">{WORDS.empty}</p>
        </DashboardTile>
      );
    }
    return <SmallGoal goal={goals[0]} />;
  }
  return (
    <DashboardTile shape="panel" href="/plans" icon={<Target aria-hidden="true" size={20} className="text-muted" />} title={WORDS.title}>
      {goals.length === 0 ? (
        <p className="text-sm text-muted">{WORDS.empty}</p>
      ) : (
        <div className="flex flex-col">
          {goals.map((goal) => (
            <LargeRow key={goal.id} goal={goal} />
          ))}
          {more > 0 && <p className="pt-1 text-sm text-muted">{DASHBOARD_WIDGET_WORDS.moreRows(more)}</p>}
        </div>
      )}
    </DashboardTile>
  );
}
