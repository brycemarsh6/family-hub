"use client";

import { BackLink } from "./BackLink";
import { HAMBURGER_ROW_HEIGHT } from "@/lib/appChrome";

/**
 * The Calendar page's "back to where you came from" row. It sits in the
 * hamburger's row (to the right of the button), and its bottom margin cancels
 * the lift CalendarHeader applies to itself, so the header lands right under
 * it and the calendar below keeps its layout. Client only because the row
 * height constant lives in a client module.
 */
export function CalendarBackRow({ href, label }: { href: string; label: string }) {
  return (
    <div
      className="flex h-12 items-start pl-14"
      style={{ marginTop: `calc(-1 * ${HAMBURGER_ROW_HEIGHT})`, marginBottom: HAMBURGER_ROW_HEIGHT }}
    >
      <BackLink href={href} label={label} />
    </div>
  );
}
