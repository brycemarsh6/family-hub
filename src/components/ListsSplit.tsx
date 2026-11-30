"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";

/** Renders its children on document.body. Quick Lists' sheets and Undo bar use it so none sits inside the split's @container (STRUCTURE.md "Wide pages", rule 1). Mount it only after a tap, so there is no server render of it. */
export function ListsPortal({ children }: { children: ReactNode }) {
  return createPortal(children, document.body);
}

/**
 * The two-pane frame for /lists and /lists/[id]: the lists on the left, the open
 * list on the right. Below a 52rem container it is one screen at a time: `phone`
 * says which pane shows. From 52rem both show. The one @container wraps the two
 * panes only; every sheet and the Undo bar are portaled out (ListsPortal).
 * `right` null (no lists) leaves the page background there.
 */
export function ListsSplit({
  left,
  right,
  phone,
  loading = false,
}: {
  left: ReactNode;
  right: ReactNode;
  phone: "left" | "right";
  loading?: boolean;
}) {
  return (
    <div className="py-2" data-page-width="wide" {...(loading ? { role: "status", "aria-label": "Loading" } : {})}>
      <div className="@container">
        <div className="flex items-start gap-6">
          <div
            className={`min-w-0 max-w-3xl flex-1 @min-[52rem]:block @min-[52rem]:max-w-none @min-[52rem]:w-96 @min-[52rem]:flex-none ${
              phone === "left" ? "block" : "hidden"
            }`}
          >
            {left}
          </div>
          {right && (
            <div
              className={`min-w-0 max-w-3xl flex-1 @min-[52rem]:block @min-[52rem]:max-w-none @min-[52rem]:rounded-2xl @min-[52rem]:bg-surface @min-[52rem]:px-8 @min-[52rem]:pt-2 @min-[52rem]:pb-6 ${
                phone === "right" ? "block" : "hidden"
              }`}
            >
              {right}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
