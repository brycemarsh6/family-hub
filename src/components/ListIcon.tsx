import { Check, Gift, House, List, Luggage, ShoppingBag, Star, Wrench, type LucideIcon } from "lucide-react";
import { listColorVar, type ListColor, type ListIcon } from "@/lib/lists/listLook";

// The seven icon keys a list may store (src/lib/lists/listLook.ts), drawn with
// Lucide outline icons. A key is mapped here, never stored as a Lucide name.
const GLYPHS: Record<ListIcon, LucideIcon> = {
  list: List,
  wrench: Wrench,
  bag: ShoppingBag,
  gift: Gift,
  home: House,
  star: Star,
  luggage: Luggage,
};

/** The bare Lucide icon for a key (the sheet's icon choices use it on a neutral circle). */
export function ListGlyph({ icon, size, className }: { icon: ListIcon; size: number; className?: string }) {
  const Glyph = GLYPHS[icon];
  return <Glyph aria-hidden="true" size={size} className={className} />;
}

const SIZES = {
  sm: { circle: "h-9 w-9", icon: 18 },
  lg: { circle: "h-[5.5rem] w-[5.5rem]", icon: 44 },
} as const;

/** The filled circle every list-colour badge is: `--list-ink` glyph on `--list-<color>` (measured in globals.css). */
export function ListColorCircle({ color, Glyph, size = "sm" }: { color: ListColor; Glyph: LucideIcon; size?: keyof typeof SIZES }) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full text-list-ink ${SIZES[size].circle}`}
      style={{ background: listColorVar(color) }}
    >
      <Glyph aria-hidden="true" size={SIZES[size].icon} />
    </span>
  );
}

/** A list's icon on a filled circle in its colour. */
export function ListIconCircle({ icon, color, size = "sm" }: { icon: ListIcon; color: ListColor; size?: keyof typeof SIZES }) {
  return <ListColorCircle color={color} Glyph={GLYPHS[icon]} size={size} />;
}

/** To-do's circle: a tick on sage (the look of the Lists home card). */
export function TodoIconCircle() {
  return <ListColorCircle color="sage" Glyph={Check} />;
}
