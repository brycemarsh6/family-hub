"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { SkeletonBlock } from "./Skeleton";
import { WEEKLY_PLAN_LINK_WORDS as WORDS } from "@/lib/weeklyPlanLinkVocabulary";

/** The frame every form sheet on the step wears: title, a close control, a scrolling body. One sheet at a time, so one Escape listener. */
export function StepFormSheet({ title, onClose, closeWord = WORDS.cancel, children }: { title: string; onClose: () => void; closeWord?: string; children: ReactNode }) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center">
      <button type="button" aria-label={WORDS.closeLabel} onClick={onClose} className="absolute inset-0 bg-black/40" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex max-h-[90vh] w-full flex-col overflow-y-auto rounded-t-2xl bg-surface p-4 shadow-lg md:max-w-lg md:rounded-2xl"
        style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="min-w-0 flex-1 text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} className="flex min-h-11 items-center rounded-lg px-3 text-base font-semibold text-accent transition-colors active:bg-surface-2">
            {closeWord}
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

type LoadState<T> = { status: "loading" } | { status: "failed"; message: string } | { status: "ready"; data: T };

/**
 * Asks a "load" action for a sheet's data. While it is on its way the frame shows the app's grey loading blocks; a refusal shows the
 * server's words and a failed call shows `loadError`, each with one Close in the title row. `lead` is drawn above either state (the
 * New plan sheet's For chips). Once ready the children draw the real sheet (which brings its own frame).
 */
export function StepSheetLoader<R>({
  title,
  load,
  onClose,
  lead,
  children,
}: {
  title: string;
  load: () => Promise<R>;
  onClose: () => void;
  lead?: ReactNode;
  children: (data: Exclude<R, { error: string }>) => ReactNode;
}) {
  const [state, setState] = useState<LoadState<Exclude<R, { error: string }>>>({ status: "loading" });
  const loadRef = useRef(load);

  useEffect(() => {
    let live = true;
    loadRef
      .current()
      .then((result) => {
        if (!live) return;
        if (typeof result === "object" && result !== null && "error" in result) setState({ status: "failed", message: String((result as { error: string }).error) });
        else setState({ status: "ready", data: result as Exclude<R, { error: string }> });
      })
      .catch(() => live && setState({ status: "failed", message: WORDS.loadError }));
    return () => {
      live = false;
    };
  }, []);

  if (state.status === "ready") return <>{children(state.data)}</>;
  return (
    <StepFormSheet title={title} onClose={onClose} closeWord={state.status === "failed" ? WORDS.close : WORDS.cancel}>
      {lead}
      {state.status === "loading" ? (
        <div role="status" aria-label={WORDS.loading} className="flex flex-col gap-3 py-2">
          <SkeletonBlock className="h-12 w-full rounded-xl" />
          <SkeletonBlock className="h-12 w-full rounded-xl" />
          <SkeletonBlock className="h-24 w-full rounded-xl" />
        </div>
      ) : (
        <p role="alert" className="rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
          {state.message}
        </p>
      )}
    </StepFormSheet>
  );
}
