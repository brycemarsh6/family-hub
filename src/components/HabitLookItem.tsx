"use client";

import type { ReactNode } from "react";
import { Check, Plus, SkipForward } from "lucide-react";
import { HabitPictureSquare } from "./HabitPicture";
import { CHECK_CIRCLE_CLASS } from "./LogButton";
import { ProgressBar } from "./ProgressBar";
import { StarChip } from "./StarChip";
import { StreakFlame } from "./HabitRow";
import { SKIPPED_THIS_WEEK_LABEL, SKIPPED_TODAY_LABEL } from "@/lib/habitVocabulary";
import { habitLookNote, type HabitPictureSize } from "@/lib/habits/habitLook";
import { isExcused } from "@/lib/habits/weekOverrides";
import type { HabitRowView } from "@/lib/habitsRead";
import { rowStars } from "@/lib/rewards/stars";
import type { LateStars } from "@/lib/rewardVocabulary";

/** The decorative 24px check: the whole item is the control, so a screen reader skips this. */
function CheckDrawing({ done, skipped, hours }: { done: boolean; skipped: boolean; hours: boolean }) {
  const look = skipped
    ? "border-2 border-dashed border-line-strong text-muted"
    : done
      ? "bg-accent text-accent-fg"
      : "border-2 border-accent bg-surface text-accent";
  return (
    <span aria-hidden="true" className={`${CHECK_CIRCLE_CLASS} shrink-0 transition-colors ${look}`}>
      {skipped ? <SkipForward size={14} /> : done ? <Check size={14} /> : hours && <Plus size={14} />}
    </span>
  );
}

/**
 * One habit in the Big list or Tiles look (mission 119, Bryce's approved mock):
 * the picture square, the name, a big star chip, one short note and the streak.
 * No Chore/Together tag, no who/when line. When the viewer may tick it, the
 * whole item is one button (the habit page opens only from List rows and
 * Manage); otherwise it is a plain box with a hidden state line. It holds no
 * state: the caller owns the optimistic flags.
 */
export function HabitLookItem({
  row,
  layout,
  pictureSize,
  showStreaks,
  lateStars,
  canTap,
  forName,
  onTap,
}: {
  row: HabitRowView;
  layout: "bigList" | "tiles";
  pictureSize: HabitPictureSize;
  showStreaks: boolean;
  lateStars: LateStars;
  /** False on a past day or a row the viewer may not tick. */
  canTap: boolean;
  /** Whose it is on Whole family; left out for Together rows and on Today. */
  forName?: string;
  onTap: (from: HTMLElement) => void;
}) {
  const tiles = layout === "tiles";
  const excused = isExcused(row);
  const finished = row.doneToday || excused;
  const skipped = row.skippedToday || (row.skippedThisWeek && !row.doneToday);
  const isHours = !!row.hours;
  const note = habitLookNote(row);
  const noteTone = finished || row.onVacation || row.skippedThisWeek ? "text-muted-strong" : "text-muted";
  const stars = isHours ? null : rowStars(row.stars, !!row.carriedFrom, lateStars);
  const suffix = forName ? ` for ${forName}` : "";

  const surface = row.doneToday ? "bg-accent-soft ring-3 ring-inset ring-accent" : excused ? "bg-surface-2" : "bg-surface";
  const shape = tiles
    ? "relative flex min-h-12 w-full flex-col items-center gap-2 px-2 pt-4 pb-3 text-center"
    : "flex min-h-12 w-full items-center gap-3 p-2.5 pr-1 text-left";
  const className = `${shape} rounded-3xl ${surface}`;

  const text: ReactNode = (
    <span className={`flex min-w-0 flex-col gap-1 ${tiles ? "items-center" : "flex-1 items-start"}`}>
      <span className={`${tiles ? "text-lg" : "text-xl"} font-bold ${finished ? "text-muted-strong" : ""}`}>{row.title}</span>
      <StarChip stars={stars} size="big" />
      {note && <span className={`text-sm ${noteTone}`}>{note}</span>}
      {showStreaks && row.streakLabel && <StreakFlame label={row.streakLabel} />}
      {row.hours && (
        <span className="w-full">
          <ProgressBar fraction={row.hours.fraction} label={`${row.title}: ${row.hours.doneText}`} />
        </span>
      )}
    </span>
  );
  const picture = <HabitPictureSquare picture={row.picture} title={row.title} icon={row.icon} kind={row.kind} size={pictureSize} muted={finished} fill={tiles} />;
  const check = <CheckDrawing done={row.doneToday} skipped={!!skipped} hours={isHours} />;
  const inner = tiles ? (
    <>
      <span className="absolute right-2 top-2 flex h-12 w-12 items-start justify-end">{check}</span>
      {picture}
      {text}
    </>
  ) : (
    <>
      {picture}
      {text}
      <span className="flex h-12 w-12 shrink-0 items-center justify-center">{check}</span>
    </>
  );

  if (canTap && !skipped) {
    return (
      <button
        type="button"
        onClick={(event) => onTap(event.currentTarget)}
        aria-pressed={isHours ? undefined : row.doneToday}
        aria-label={isHours ? `Add time to ${row.title}${suffix}` : `${row.doneToday ? `Undo ${row.title}` : `Mark ${row.title} done`}${suffix}`}
        className={className}
      >
        {inner}
      </button>
    );
  }
  const state = skipped ? (row.skippedToday ? SKIPPED_TODAY_LABEL : SKIPPED_THIS_WEEK_LABEL) : row.doneToday ? `${row.title} is done` : `${row.title} is not done yet`;
  return (
    <div className={className}>
      {inner}
      <span className="sr-only">{state}</span>
    </div>
  );
}
