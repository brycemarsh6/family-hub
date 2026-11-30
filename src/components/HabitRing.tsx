"use client";

import { Check, Flame } from "lucide-react";
import { HabitIcon } from "./HabitIcon";
import type { HabitRowView } from "@/lib/habitsRead";
import { habitBarLabel, habitFill } from "@/lib/habitsDashboard";

/** The ring's width in px: the Small widget's ring and the Rings styles' ring (decision 285's tap target stays 56px or more). */
export const RING_SIZES = { s: 76, m: 56 } as const;
const STROKE = 6;

/** The habit's name, one line with an ellipsis. */
export function RingName({ row }: { row: HabitRowView }) {
  return <span className="block w-full truncate text-center text-sm font-medium">{row.title}</span>;
}

/** The streak under a ring: the flame and the count, only for a habit when the person shows streaks (a chore never has one). */
export function RingStreak({ row, showStreaks }: { row: HabitRowView; showStreaks: boolean }) {
  if (!showStreaks || row.kind !== "habit" || !row.streakLabel) return null;
  return (
    <span className="inline-flex items-center gap-0.5 text-sm font-semibold text-streak">
      <Flame aria-hidden="true" size={14} />
      {row.streakLabel}
    </span>
  );
}

/**
 * One habit as a ring (decisions 284 to 286): sage fill by this period's
 * progress, the habit's icon in the middle and a check once full. The whole
 * ring is the button (decision 285): a tap checks the habit off, or opens the
 * hours log for an hours habit. Its name and streak sit under it, unless the
 * caller draws them itself (`caption={false}`, the Small tile's link).
 */
export function HabitRing({
  row,
  size,
  showStreaks,
  onToggle,
  caption = true,
}: {
  row: HabitRowView;
  size: keyof typeof RING_SIZES;
  showStreaks: boolean;
  onToggle: (from: HTMLElement) => void;
  caption?: boolean;
}) {
  const px = RING_SIZES[size];
  const fill = habitFill(row);
  const radius = (px - STROKE) / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="flex min-w-0 flex-col items-center gap-1">
      <button
        type="button"
        aria-pressed={row.hours ? undefined : row.doneToday}
        aria-label={`${row.title}, ${habitBarLabel(row)}`}
        onClick={(event) => onToggle(event.currentTarget)}
        className="relative flex shrink-0 items-center justify-center rounded-full text-muted transition-transform active:scale-95"
        style={{ width: px, height: px }}
      >
        <svg aria-hidden="true" width={px} height={px} viewBox={`0 0 ${px} ${px}`} className="absolute inset-0 -rotate-90">
          <circle cx={px / 2} cy={px / 2} r={radius} fill="none" strokeWidth={STROKE} className="stroke-surface-2" />
          <circle
            cx={px / 2}
            cy={px / 2}
            r={radius}
            fill="none"
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - fill)}
            className="stroke-accent"
          />
        </svg>
        {fill === 1 ? (
          <Check aria-hidden="true" size={size === "s" ? 28 : 22} className="text-accent" />
        ) : (
          <HabitIcon name={row.icon} kind={row.kind} size={size === "s" ? 28 : 22} />
        )}
      </button>
      {caption && (
        <>
          <RingName row={row} />
          <RingStreak row={row} showStreaks={showStreaks} />
        </>
      )}
    </div>
  );
}
