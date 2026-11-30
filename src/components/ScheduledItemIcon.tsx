import { CalendarDays, Square, SquareCheck } from "lucide-react";

/** The icon for something scheduled from a Weekly Planning step: an event, an open task or a done task (done is `text-accent`, like the step's tick). */
export function ScheduledItemIcon({ kind, done, size, className = "" }: { kind: "event" | "task"; done: boolean; size: number; className?: string }) {
  if (kind === "event") return <CalendarDays aria-hidden="true" size={size} className={`shrink-0 text-muted ${className}`} />;
  if (done) return <SquareCheck aria-hidden="true" size={size} className={`shrink-0 text-accent ${className}`} />;
  return <Square aria-hidden="true" size={size} className={`shrink-0 text-muted ${className}`} />;
}
