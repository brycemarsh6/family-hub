import { Check } from "lucide-react";
import { listColorVar, type ListColor } from "@/lib/lists/listLook";

/**
 * The 24px round check that sits inside a 48px tap target (To-do rows, list
 * items and the Lists dashboard tile). The visual only: the caller owns the
 * button, its label and `aria-pressed`. Open is a muted ring; checked is
 * filled in the list's color with a tick, so done never rides on color alone.
 * `dashed` is the "New item" circle.
 */
export function RoundCheck(
  props: { checked?: boolean; color: ListColor; dashed?: false } | { dashed: true; checked?: undefined; color?: undefined },
) {
  if (props.dashed) return <span aria-hidden="true" className="h-6 w-6 rounded-full border-2 border-dashed border-line-strong" />;
  const { checked = false, color } = props;
  return (
    <span
      aria-hidden="true"
      className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors ${
        checked ? "border-transparent text-list-ink" : "border-muted"
      }`}
      style={checked ? { background: listColorVar(color) } : undefined}
    >
      {checked && <Check size={16} strokeWidth={3} />}
    </span>
  );
}
