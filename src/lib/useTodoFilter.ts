"use client";

// To-do's People filter as one hook (mission 117): the saved hidden people
// (see peopleFilterStore.ts) run through the pure rule in lists/todoFilter.ts.
// The page and the Lists cards both call it, so their numbers agree.

import { useCallback, useMemo } from "react";
import { startingCalendarFilter } from "./calendarFilter";
import { todoFilterCount, todoHiddenPeople, todoToggleHidden } from "./lists/todoFilter";
import { usePeopleFilter } from "./peopleFilterStore";

export function useTodoFilter(
  viewerId: string,
  viewingId: string | null,
  personIds: readonly string[],
): { hidden: string[]; count: number; toggle: (id: string) => void; showEveryone: () => void } {
  const [saved, setSaved] = usePeopleFilter("todo", viewerId, viewingId);
  // personIds is usually a fresh array each render, so key the memo by its contents.
  const idsKey = personIds.join("|");
  const hidden = useMemo(
    () => todoHiddenPeople(saved, viewingId, idsKey === "" ? [] : idsKey.split("|")),
    [saved, viewingId, idsKey],
  );
  const toggle = useCallback(
    (id: string) => {
      const current = saved ?? startingCalendarFilter(idsKey === "" ? [] : idsKey.split("|"), viewingId).hiddenPeople;
      setSaved(todoToggleHidden(current, id));
    },
    [saved, setSaved, idsKey, viewingId],
  );
  const showEveryone = useCallback(() => setSaved([]), [setSaved]);
  return { hidden, count: todoFilterCount(hidden), toggle, showEveryone };
}
