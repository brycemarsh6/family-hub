"use client";

import { Check } from "lucide-react";
import { HabitPicture } from "./HabitPicture";
import { StreakFlame } from "./HabitRow";
import type { HabitRowView } from "@/lib/habitsRead";
import { habitBarName, habitFill } from "@/lib/habitsDashboard";

/** The ring's drawing size in px, the viewBox's units: the Small widget's ring and the Rings styles' ring (decision 285's tap target stays 56px or more). It is drawn in rem so Text size grows it. */
export const RING_SIZES = { s: 76, m: 56 } as const;
const STROKE = 6;
/** The picture box inside a ring, in rem (46px and 34px); the picture fills it, so Text size grows it too. */
const ICON_BOX = { s: "h-[2.875rem] w-[2.875rem]", m: "h-[2.125rem] w-[2.125rem]" } as const;
/** The full-ring Check's box, in rem (28px and 22px): it keeps the old icon size. */
const CHECK_BOX = { s: "h-7 w-7", m: "h-[1.375rem] w-[1.375rem]" } as const;

/** The habit's name, one line with an ellipsis. */
export function RingName({ row }: { row: HabitRowView }) {
  return <span className="block w-full truncate text-center text-sm font-medium">{row.title}</span>;
}

/** The streak under a ring: the flame and the count, only for a habit when the person shows streaks (a chore never has one). */
export function RingStreak({ row, showStreaks }: { row: HabitRowView; showStreaks: boolean }) {
  if (!showStreaks || row.kind !== "habit" || !row.streakLabel) return null;
  return <StreakFlame label={row.streakLabel} />;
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
        aria-label={habitBarName(row)}
        onClick={(event) => onToggle(event.currentTarget)}
        className="relative flex shrink-0 items-center justify-center rounded-full text-muted transition-transform active:scale-95"
        style={{ width: `${px / 16}rem`, height: `${px / 16}rem` }}
      >
        <svg aria-hidden="true" width="100%" height="100%" viewBox={`0 0 ${px} ${px}`} className="absolute inset-0 -rotate-90">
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
        <span className={`flex items-center justify-center ${ICON_BOX[size]}`}>
          {fill === 1 ? (
            <span className={`flex items-center justify-center [&>svg]:h-full [&>svg]:w-full ${CHECK_BOX[size]}`}>
              <Check aria-hidden="true" className="text-accent" />
            </span>
          ) : (
            <HabitPicture picture={row.picture} title={row.title} icon={row.icon} kind={row.kind} size={size === "s" ? 46 : 34} iconSize={size === "s" ? 28 : 22} />
          )}
        </span>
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
