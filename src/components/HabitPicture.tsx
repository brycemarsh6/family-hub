import { pictureFor } from "@/lib/habits/pictureFor";
import type { HabitKind } from "@/lib/habitVocabulary";
import type { HabitPictureSize } from "@/lib/habits/habitLook";
import { HabitIcon } from "./HabitIcon";

/**
 * A habit's or chore's picture. It works out which colorful picture to show
 * from the saved choice and the habit's name (see `pictureFor`); when there is
 * none (no match, or set to No picture) it draws the outline icon exactly as
 * before. The size is the same number the icon used, but the picture is
 * sized in rem so it grows with Text size, the way globals.css zooms Lucide
 * icons. Every place a habit or chore shows a picture uses this one component.
 */
export function HabitPicture({
  picture,
  title,
  icon,
  kind,
  size = 22,
  iconSize = size,
  muted = false,
}: {
  picture: string | null;
  title: string;
  icon: string | null;
  kind: HabitKind;
  size?: number;
  /** The outline icon's size when there is no picture; defaults to `size`, so a big picture can fall back to a small icon. */
  iconSize?: number;
  /** A finished row: the picture is dimmed (the outline icon is greyed by its parent). */
  muted?: boolean;
}) {
  const id = pictureFor({ picture, title });
  if (id === null) return <HabitIcon name={icon} kind={kind} size={iconSize} />;
  const side = `${size / 16}rem`;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- tiny fixed static files, already optimized; next/image would add nothing
    <img
      src={`/habit-pictures/${id}.webp`}
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
      className={`shrink-0 rounded-sm object-contain${muted ? " opacity-60" : ""}`}
      style={{ width: side, height: side }}
    />
  );
}

/** The square's whole class strings per size (3.5, 5.25 and 7 rem, so Text size grows them), written out so Tailwind finds them. The one home of the three sizes. Each shrinks to 38% of a narrow row (a 220px column caps it near 80px). */
const SQUARE_CLASSES: Record<HabitPictureSize, string> = {
  small: "w-14 max-w-[38%] aspect-square",
  medium: "w-[5.25rem] max-w-[38%] aspect-square",
  large: "w-28 max-w-[38%] aspect-square",
};

/** For a tile that must shrink rather than overflow: small and medium are `w-full max-w-<side> aspect-square`; large fills the whole tile (mission 124). */
const SQUARE_FILL_CLASSES: Record<HabitPictureSize, string> = {
  small: "w-full max-w-14 aspect-square",
  medium: "w-full max-w-[5.25rem] aspect-square",
  large: "w-full aspect-square",
};

/** Whole family Big list below a 20rem column (mission 119, option A): the square becomes the tile's, shrinking to the column. Added to the row shape's classes, so it needs the named `look` container. */
const SQUARE_NARROW_CLASSES: Record<HabitPictureSize, string> = {
  small: "@max-[20rem]/look:w-full @max-[20rem]/look:max-w-14",
  medium: "@max-[20rem]/look:w-full @max-[20rem]/look:max-w-[5.25rem]",
  large: "@max-[20rem]/look:w-full @max-[20rem]/look:max-w-28",
};

/** The outline icon's size in px inside the square (about half of it), for a habit with no picture. */
const SQUARE_ICON_PX: Record<HabitPictureSize, number> = { small: 28, medium: 40, large: 56 };

/**
 * A habit's picture in a rounded square at one of the three Habits look sizes
 * (mission 119). The picture fills 86% of the square; with no picture the
 * outline icon sits centred at about half. `fill` lets the square shrink to
 * its cell (a narrow tile) instead of overflowing. Decorative: the name says
 * what it is.
 */
export function HabitPictureSquare({
  picture,
  title,
  icon,
  kind,
  size,
  muted = false,
  fill = false,
  narrowTile = false,
}: {
  picture: string | null;
  title: string;
  icon: string | null;
  kind: HabitKind;
  size: HabitPictureSize;
  /** A finished row: the picture is dimmed (the outline icon is greyed). */
  muted?: boolean;
  fill?: boolean;
  /** Big list on Whole family: below a 20rem `look` container the square is the tile's (full width up to its size). */
  narrowTile?: boolean;
}) {
  const id = pictureFor({ picture, title });
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-2xl bg-accent-soft ${fill ? SQUARE_FILL_CLASSES[size] : SQUARE_CLASSES[size]}${narrowTile ? ` ${SQUARE_NARROW_CLASSES[size]}` : ""}`}
    >
      {id === null ? (
        <span className={`flex ${muted ? "text-muted" : "text-accent"}`}>
          <HabitIcon name={icon} kind={kind} size={SQUARE_ICON_PX[size]} />
        </span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- tiny fixed static files, already optimized; next/image would add nothing
        <img
          src={`/habit-pictures/${id}.webp`}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className={`h-[86%] w-[86%] object-contain${muted ? " opacity-60" : ""}`}
        />
      )}
    </span>
  );
}
