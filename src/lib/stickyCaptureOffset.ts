// Offset math for the feedback screenshot (captureScreenshot.ts). A
// `position: sticky` bar (Weekly Planning's bottom bar, the Schedule header)
// is drawn on screen away from where it sits in the page flow. The copy of the
// page the screenshot library draws has no scrolling, so the bar would land at
// its flow position instead. The fix is to draw it `relative`, moved by the
// gap between the two positions. Pure, so it is testable without a browser.

export type Point = { left: number; top: number };

/** The inline style that places a bar at its on-screen spot (`inflow` is where it sits with sticking turned off). */
export function stickyOverrideStyle(live: Point, inflow: Point): Record<string, string> {
  return {
    position: "relative",
    top: `${live.top - inflow.top}px`,
    left: `${live.left - inflow.left}px`,
    bottom: "auto",
    right: "auto",
  };
}
