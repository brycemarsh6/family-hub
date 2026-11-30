// Quick Lists' look (L1): the six list colors and the icon keys a list may
// store. A list stores a key, never a hex or a Lucide name; the colors are
// `--list-<key>` tokens in globals.css and the icons are mapped to Lucide
// components where they are drawn. No React, no lucide here, so a Server
// Action can use it. The narrowers repair an unknown stored value.

export const LIST_COLORS = ["sage", "blue", "brick", "rust", "gold", "plum"] as const;
export type ListColor = (typeof LIST_COLORS)[number];
export const DEFAULT_LIST_COLOR: ListColor = "sage";

export const LIST_ICONS = ["list", "wrench", "bag", "gift", "home", "star", "luggage"] as const;
export type ListIcon = (typeof LIST_ICONS)[number];
export const DEFAULT_LIST_ICON: ListIcon = "list";

export function toListColor(raw: unknown): ListColor {
  return LIST_COLORS.find((color) => color === raw) ?? DEFAULT_LIST_COLOR;
}

export function toListIcon(raw: unknown): ListIcon {
  return LIST_ICONS.find((icon) => icon === raw) ?? DEFAULT_LIST_ICON;
}

/** The CSS color for a list's color key. */
export function listColorVar(color: ListColor): string {
  return `var(--list-${color})`;
}
