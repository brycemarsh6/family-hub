"use client";

import { useId, type ReactNode } from "react";
import { HabitPictureSquare } from "./HabitPicture";
import { CheckCircle } from "./LogButton";
import { ProgressBar } from "./ProgressBar";
import { StarChip } from "./StarChip";
import { StreakFlame } from "./HabitRow";
import { SKIPPED_THIS_WEEK_LABEL, SKIPPED_TODAY_LABEL } from "@/lib/habitVocabulary";
import { habitLookNote } from "@/lib/habitLookNote";
import type { HabitPictureSize } from "@/lib/habits/habitLook";
import { isExcused } from "@/lib/habits/weekOverrides";
import type { HabitRowView } from "@/lib/habitsRead";
import { rowStars } from "@/lib/rewards/stars";
import type { LateStars } from "@/lib/rewardVocabulary";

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
  const noteId = useId();
  const starsId = useId();
  const tiles = layout === "tiles";
  const excused = isExcused(row);
  const finished = row.doneToday || excused;
  const skipped = row.skippedToday || (row.skippedThisWeek && !row.doneToday);
  const isHours = !!row.hours;
  const note = habitLookNote(row);
  const noteTone = finished || row.onVacation || row.skippedThisWeek ? "text-muted-strong" : "text-muted";
  const stars = isHours ? null : rowStars(row.stars, !!row.carriedFrom, lateStars);
  const hasStars = !!stars && stars >= 1;
  const suffix = forName ? ` for ${forName}` : "";

  const surface = row.doneToday ? "bg-accent-soft ring-3 ring-inset ring-accent" : excused ? "bg-surface-2 ring-1 ring-inset ring-line" : "bg-surface ring-1 ring-inset ring-line";
  const shape = tiles
    ? "relative flex min-h-12 w-full flex-col items-center gap-2 px-2 pt-4 pb-3 text-center"
    : "flex min-h-12 w-full items-center gap-3 p-2.5 pr-1 text-left @max-[20rem]/look:relative @max-[20rem]/look:flex-col @max-[20rem]/look:gap-2 @max-[20rem]/look:px-2 @max-[20rem]/look:pt-4 @max-[20rem]/look:pb-3 @max-[20rem]/look:text-center";
  const className = `${shape} rounded-3xl ${surface}`;

  const text: ReactNode = (
    <span className={`flex min-w-0 max-w-full flex-col gap-1 ${tiles ? "items-center" : "flex-1 items-start @max-[20rem]/look:flex-none @max-[20rem]/look:items-center"}`}>
      <span className={`${tiles ? "text-lg" : "text-xl @max-[20rem]/look:text-lg"} max-w-full font-bold [overflow-wrap:anywhere] ${finished ? "text-muted-strong" : ""}`}>{row.title}</span>
      {hasStars && (
        <span id={starsId}>
          <StarChip stars={stars} size="big" />
        </span>
      )}
      {note && (
        <span id={noteId} className={`max-w-full text-sm [overflow-wrap:anywhere] ${noteTone}`}>
          {note}
        </span>
      )}
      {showStreaks && row.streakLabel && (tiles ? (
        <span className="flex max-w-full flex-wrap justify-center">
          <StreakFlame label={row.streakLabel} />
        </span>
      ) : (
        <StreakFlame label={row.streakLabel} />
      ))}
      {row.hours && (
        // Its words are already the note; a progressbar inside a button is noise.
        <span aria-hidden="true" className="w-full">
          <ProgressBar fraction={row.hours.fraction} label={`${row.title}: ${row.hours.doneText}`} />
        </span>
      )}
    </span>
  );
  const picture = <HabitPictureSquare picture={row.picture} title={row.title} icon={row.icon} kind={row.kind} size={pictureSize} muted={finished} fill={tiles} narrowTile={!tiles} />;
  const isButton = canTap && !skipped;
  // A plain marker (never the live accent ring) whenever the item is not a button.
  const check = <CheckCircle state={skipped ? "skipped" : row.doneToday ? "done" : isButton ? "open" : "plain"} plus={isHours} />;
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
      <span className="flex h-12 w-12 shrink-0 items-center justify-center @max-[20rem]/look:absolute @max-[20rem]/look:top-2 @max-[20rem]/look:right-2 @max-[20rem]/look:items-start @max-[20rem]/look:justify-end">{check}</span>
    </>
  );

  if (isButton) {
    return (
      <button
        type="button"
        onClick={(event) => onTap(event.currentTarget)}
        aria-pressed={isHours ? undefined : row.doneToday}
        aria-describedby={[note && noteId, hasStars && starsId].filter(Boolean).join(" ") || undefined}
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
