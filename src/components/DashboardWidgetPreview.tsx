import { BookOpen, CalendarDays, Hourglass, House, List, ListChecks, Package, ShoppingCart, Target, UtensilsCrossed } from "lucide-react";
import type { ComponentType } from "react";
import { GoalsWidgetPreview } from "./GoalsWidgetPreview";
import { DASHBOARD_WIDGETS } from "@/lib/dashboardWidgets";
import { HABIT_STYLE_ROWS } from "@/lib/habitsDashboard";
import type { DashboardWidgetKind, WidgetSize, WidgetStyle } from "@/lib/dashboardWidgets";

/** The same Lucide icon each real tile draws in its header. */
const KIND_ICONS: Record<DashboardWidgetKind, ComponentType<{ size?: number; className?: string; "aria-hidden"?: "true" }>> = {
  todayMeals: UtensilsCrossed,
  calendar: CalendarDays,
  habits: ListChecks,
  chores: House,
  goals: Target,
  inventory: Package,
  grocery: ShoppingCart,
  expiring: Hourglass,
  recipes: BookOpen,
  lists: List,
};

/** Shape follows the size: Small a narrow square, Medium 2:1, Large a taller square as wide as Medium, Extra large 2:1 and wider. */
const SHAPES: Record<WidgetSize, string> = {
  s: "aspect-square w-[88px]",
  m: "aspect-[2/1] w-44",
  l: "aspect-square w-44",
  xl: "aspect-[2/1] w-56",
};

/** Extra large of a strip kind (Meal plan on the iPad) is one wide, short strip, visibly shorter than the usual 2:1. */
const STRIP_SHAPE = "aspect-[3/1] w-56";

function shapeOf(kind: DashboardWidgetKind, size: WidgetSize): string {
  return size === "xl" && DASHBOARD_WIDGETS[kind].xlStrip ? STRIP_SHAPE : SHAPES[size];
}

/** How many neutral placeholder lines each size draws under the header. */
const LINES: Record<WidgetSize, string[]> = {
  s: ["w-3/4"],
  m: ["w-3/4", "w-1/2"],
  l: ["w-full", "w-3/4", "w-1/2"],
  xl: ["w-full", "w-3/4", "w-1/2"],
};

/** A short bar with a filled part, the Bars miniature's row. */
function MiniBar({ fill }: { fill: string }) {
  return (
    <div className="h-1.5 w-full rounded-full bg-line">
      <div className={`h-full rounded-full bg-accent ${fill}`} />
    </div>
  );
}

/** A small circle outline, the Ring and Rings miniature. */
function MiniRing({ big = false }: { big?: boolean }) {
  return <div className={`shrink-0 rounded-full border-2 border-accent ${big ? "h-9 w-9" : "h-5 w-5"}`} />;
}

/** One row of seven dots, a week; a Week report row has its count column to the left of the dots, as the real tile does. */
function MiniWeekRow({ withCount = false }: { withCount?: boolean }) {
  return (
    <div className="flex items-center gap-1">
      {withCount && <div className="h-1.5 w-3 shrink-0 rounded-full bg-line" />}
      <div className="grid flex-1 grid-cols-7 gap-1">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className={`aspect-square rounded-full ${i < 4 ? "bg-accent" : "bg-line"}`} />
        ))}
      </div>
    </div>
  );
}

const FILLS = ["w-3/4", "w-1/2", "w-full", "w-1/4", "w-2/3", "w-1/3"];

/** The drawing under the header for a style; the neutral lines when the kind has none (or List). */
function StyleBody({ size, style }: { size: WidgetSize; style: WidgetStyle | undefined }) {
  if (style === "rings") {
    const count = size === "l" ? HABIT_STYLE_ROWS.rings.l : HABIT_STYLE_ROWS.rings.m;
    return (
      <div className="grid grid-cols-4 gap-1.5">
        {Array.from({ length: count }, (_, i) => (
          <MiniRing key={i} />
        ))}
      </div>
    );
  }
  if (style === "bars") {
    const count = size === "l" ? HABIT_STYLE_ROWS.bars.l : HABIT_STYLE_ROWS.bars.m;
    return (
      <div className="flex flex-col gap-1.5">
        {FILLS.slice(0, count).map((fill, i) => (
          <MiniBar key={i} fill={fill} />
        ))}
      </div>
    );
  }
  if (style === "week") {
    return (
      <div className="flex flex-col gap-1">
        {Array.from({ length: 4 }, (_, i) => (
          <MiniWeekRow key={i} />
        ))}
      </div>
    );
  }
  if (style === "barsGrid") {
    return (
      <div className="grid grid-cols-2 gap-x-2 gap-y-1.5">
        {FILLS.map((fill, i) => (
          <MiniBar key={i} fill={fill} />
        ))}
      </div>
    );
  }
  if (style === "weekReport") {
    return (
      <div className="flex flex-col gap-1">
        {Array.from({ length: 4 }, (_, i) => (
          <MiniWeekRow key={i} withCount />
        ))}
      </div>
    );
  }
  return (
    <>
      {LINES[size].map((width, i) => (
        <div key={i} className={`h-1.5 rounded-full bg-line ${width}`} />
      ))}
    </>
  );
}

/** A short rounded bar, the miniature's text line. */
function Line({ width }: { width: string }) {
  return <div className={`h-1.5 rounded-full bg-line ${width}`} />;
}

/** A small square box beside a line: a shopping row. */
function MiniCheckRow({ width }: { width: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className="h-2.5 w-2.5 shrink-0 rounded-[3px] border-2 border-muted" />
      <Line width={width} />
    </div>
  );
}

/** A line with a small pill at its end: an Expiring row. */
function MiniPillRow({ width, pill }: { width: string; pill: string }) {
  return (
    <div className="flex items-center justify-between gap-1.5">
      <Line width={width} />
      <div className={`h-2 w-4 shrink-0 rounded-full ${pill}`} />
    </div>
  );
}

/** A meal-name tick then a line: one row of the Week or Today list. */
function MiniMealRow({ width, accent = false }: { width: string; accent?: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className={`h-1.5 w-3 shrink-0 rounded-full ${accent ? "bg-accent" : "bg-muted"}`} />
      <Line width={width} />
    </div>
  );
}

/** The Kitchen widgets' drawings (W4), or null for a size they draw with the neutral lines. */
function KitchenBody({ kind, size, style }: { kind: DashboardWidgetKind; size: WidgetSize; style: WidgetStyle | undefined }) {
  if (kind === "todayMeals") {
    if (size === "s") {
      return (
        <div className="flex flex-col gap-1">
          <div className="h-1.5 w-1/2 rounded-full bg-accent" />
          <Line width="w-full" />
          <Line width="w-2/3" />
        </div>
      );
    }
    if (size === "xl") {
      // The strip: seven short day columns side by side.
      return (
        <div className="grid flex-1 grid-cols-7 gap-1">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className={`rounded-md ${i === 2 ? "bg-accent" : "bg-line"}`} />
          ))}
        </div>
      );
    }
    if (size === "l" && style === "week") {
      return (
        <div className="flex flex-col gap-1.5">
          {FILLS.concat(FILLS[0]).map((fill, i) => (
            <MiniMealRow key={i} width={fill} accent={i === 2} />
          ))}
        </div>
      );
    }
    if (size === "l") {
      return (
        <div className="flex flex-col gap-1">
          {["w-3/4", "w-1/2", "w-full", "w-1/3", "w-2/3", "w-1/2", "w-3/4"].map((fill, i) => (
            <MiniMealRow key={i} width={fill} accent={i === 0 || i === 4} />
          ))}
        </div>
      );
    }
    return null;
  }
  if (kind === "grocery") {
    if (size === "s") return <div className="text-2xl font-bold leading-none text-muted">12</div>;
    if (size === "m") {
      return (
        <div className="flex flex-wrap gap-1">
          {["w-8", "w-6", "w-7"].map((width, i) => (
            <div key={i} className={`h-3 rounded-full bg-line ${width}`} />
          ))}
        </div>
      );
    }
    return (
      <div className="flex flex-col gap-1.5">
        {FILLS.map((fill, i) => (
          <MiniCheckRow key={i} width={fill} />
        ))}
      </div>
    );
  }
  if (kind === "inventory") {
    if (size === "s") return <div className="text-2xl font-bold leading-none text-muted">142</div>;
    return (
      <div className="flex flex-col gap-1.5">
        <div className="grid grid-cols-3 gap-1">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="h-4 rounded-md bg-line" />
          ))}
        </div>
        <Line width="w-3/4" />
      </div>
    );
  }
  if (kind === "expiring") {
    if (size === "s") {
      return (
        <div className="flex flex-col gap-1.5">
          <div className="text-base font-bold leading-none text-muted">4</div>
          <MiniPillRow width="w-1/2" pill="bg-danger-soft" />
        </div>
      );
    }
    return (
      <div className="flex flex-col gap-1.5">
        <MiniPillRow width="w-1/2" pill="bg-danger-soft" />
        <MiniPillRow width="w-2/3" pill="bg-warn-soft" />
        <MiniPillRow width="w-1/3" pill="bg-warn-soft" />
        <MiniPillRow width="w-3/4" pill="bg-line" />
        <MiniPillRow width="w-1/2" pill="bg-line" />
      </div>
    );
  }
  return null;
}

/** The Lists miniature: Small a count, bigger sizes a few round dots each beside a line. */
function ListsBody({ size }: { size: WidgetSize }) {
  if (size === "s") return <div className="text-2xl font-bold leading-none text-muted">3</div>;
  const rows = size === "m" ? 2 : 3;
  return (
    <div className="flex flex-col gap-1.5">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-1.5">
          <div className="h-3 w-3 shrink-0 rounded-full border-2 border-accent" />
          <div className={`h-1.5 rounded-full bg-line ${FILLS[i]}`} />
        </div>
      ))}
    </div>
  );
}

/**
 * A drawn miniature of a widget at one size and style, for the Customize
 * gallery. It is not live data: the kind's icon and name plus a drawing of the
 * style (a ring, rings, bars, a week of dots), or a few neutral placeholder
 * lines for List and for kinds without styles, so a person can see how much
 * room each size takes and what it looks like. Decorative only
 * (`aria-hidden`); the button around it carries the accessible name.
 */
export default function DashboardWidgetPreview({
  kind,
  size,
  style,
}: {
  kind: DashboardWidgetKind;
  size: WidgetSize;
  style?: WidgetStyle;
}) {
  const Icon = KIND_ICONS[kind];
  // The real Small Ring tile has no header: the ring alone, centered.
  if (style === "ring") {
    return (
      <div
        aria-hidden="true"
        className={`flex flex-col items-center justify-center overflow-hidden rounded-xl border border-line bg-surface-2 p-2.5 ${shapeOf(kind, size)}`}
      >
        <MiniRing big />
      </div>
    );
  }
  return (
    <div
      aria-hidden="true"
      className={`flex flex-col gap-1.5 overflow-hidden rounded-xl border border-line bg-surface-2 p-2.5 ${shapeOf(kind, size)}`}
    >
      <div className={`flex gap-1.5 text-muted ${size === "s" ? "flex-col items-start" : "items-center"}`}>
        <Icon aria-hidden="true" size={14} className="shrink-0" />
        <span className="truncate text-xs font-semibold">{DASHBOARD_WIDGETS[kind].label}</span>
      </div>
      {kind === "lists" ? <ListsBody size={size} /> : ((kind === "goals" ? GoalsWidgetPreview({ size }) : null) ?? KitchenBody({ kind, size, style }) ?? <StyleBody size={size} style={style} />)}
    </div>
  );
}
