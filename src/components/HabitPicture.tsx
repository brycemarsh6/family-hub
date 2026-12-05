import { pictureFor } from "@/lib/habits/pictureFor";
import type { HabitKind } from "@/lib/habitVocabulary";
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
  muted = false,
}: {
  picture: string | null;
  title: string;
  icon: string | null;
  kind: HabitKind;
  size?: number;
  /** A finished row: the picture is dimmed (the outline icon is greyed by its parent). */
  muted?: boolean;
}) {
  const id = pictureFor({ picture, title });
  if (id === null) return <HabitIcon name={icon} kind={kind} size={size} />;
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
