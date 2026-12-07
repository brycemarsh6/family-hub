import type { WidgetSize } from "@/lib/dashboardWidgets";

/** Bar widths for the Large Goals miniature's rows. */
const ROW_FILLS = ["w-3/4", "w-1/2", "w-full", "w-1/3", "w-2/3"];

/**
 * The Goals miniature's body under the header (mission 126): Small a ring,
 * Large a few rows of a name line over a bar. Medium keeps the neutral lines,
 * so this returns null for it.
 */
export function GoalsWidgetPreview({ size }: { size: WidgetSize }) {
  if (size === "s") {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="h-6 w-6 shrink-0 rounded-full border-[3px] border-accent" />
      </div>
    );
  }
  if (size === "l") {
    return (
      <div className="flex flex-col gap-1.5">
        {ROW_FILLS.map((fill, i) => (
          <div key={i} className="flex flex-col gap-0.5">
            <div className="h-1.5 w-2/3 rounded-full bg-line" />
            <div className="h-1.5 w-full rounded-full bg-line">
              <div className={`h-full rounded-full bg-accent ${fill}`} />
            </div>
          </div>
        ))}
      </div>
    );
  }
  return null;
}
