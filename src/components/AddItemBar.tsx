"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { QuantityStepper } from "./QuantityStepper";
import { setLastStore } from "@/lib/lastStore";

/** Whether a pinned add bar is mounted right now. Read at the moment of the call (a tap's failure path), never in render. */
export function addBarIsShowing(): boolean {
  return document.documentElement.style.getPropertyValue("--add-bar-height") !== "";
}

/**
 * The floating "add something" bar pinned near the bottom of the screen.
 *
 * Collapsed it's just a text box and an Add button — the fast path, which is
 * what you want when you're standing at the fridge. Start typing and it grows
 * to reveal quantity and whichever extra choices the page passes in as
 * `children` (category for groceries, category + location for the pantry).
 */
export function AddItemBar({
  action,
  placeholder,
  children,
}: {
  action: (formData: FormData) => Promise<void>;
  placeholder: string;
  /** Extra <select> fields shown once the bar is expanded. */
  children?: React.ReactNode;
}) {
  const barRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [isPending, startTransition] = useTransition();

  // Publishes the bar's live height as --add-bar-height on the root element,
  // so a bar that must sit above this one clears it even when it grows
  // (expanded) and never inherits a stale height once it is gone. Two readers:
  // Shopping's UndoBar (through the CSS variable) and the tablet's failed-tap
  // bar (through addBarIsShowing()). This writes a CSS variable; it does not
  // read browser state into React.
  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const root = document.documentElement;
    const publish = () =>
      root.style.setProperty("--add-bar-height", `${el.getBoundingClientRect().height}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--add-bar-height");
    };
  }, []);

  function handleSubmit(formData: FormData) {
    const name = String(formData.get("name") ?? "").trim();
    if (!name) return;

    // A no-op on any bar that doesn't have a store field (Inventory's) — this
    // is the one place every store-bearing submission passes through, so it's
    // where "remember what I picked" lives, rather than plumbing a callback
    // through every caller.
    const store = formData.get("store");
    if (typeof store === "string" && store) setLastStore(store);

    startTransition(async () => {
      await action(formData);
    });

    // Clear the box and keep the keyboard up, so several items can be added
    // one after another without reaching for anything.
    formRef.current?.reset();
    setQuantity(1);
    inputRef.current?.focus();
  }

  return (
    <div
      ref={barRef}
      // Sits just above the bottom edge (and the home indicator). Its left
      // edge is the pinned menu's right edge (`--app-nav-width`, set by
      // AppChrome; unset it is 0) so it lines up with the content column.
      className="fixed right-0 left-[var(--app-nav-width,0px)] bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 px-4"
    >
      <form
        ref={formRef}
        action={handleSubmit}
        onFocus={() => setExpanded(true)}
        onBlur={(event) => {
          // Collapse only when focus leaves the bar entirely and nothing's typed.
          if (event.currentTarget.contains(event.relatedTarget as Node)) return;
          if (!inputRef.current?.value) setExpanded(false);
        }}
        className="mx-auto flex max-w-3xl flex-col gap-2 rounded-2xl border border-line bg-surface p-2 shadow-lg shadow-black/5"
      >
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            name="name"
            type="text"
            placeholder={placeholder}
            autoComplete="off"
            aria-label={placeholder}
            className="min-h-12 min-w-0 flex-1 rounded-xl bg-surface-2 px-4 text-base outline-none placeholder:text-muted"
          />
          <button
            type="submit"
            disabled={isPending}
            className="min-h-12 shrink-0 rounded-xl bg-accent px-5 text-base font-semibold text-accent-fg transition-opacity active:opacity-80 disabled:opacity-50"
          >
            Add
          </button>
        </div>

        {expanded && (
          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-2">
            <QuantityStepper
              value={quantity}
              onChange={setQuantity}
              min={1}
              label="quantity"
              size="sm"
            />
            {/* The number lives in React state so the stepper can drive it; this
                hidden field is how it reaches the server with the form. */}
            <input type="hidden" name="quantity" value={quantity} />
            {children}
          </div>
        )}
      </form>
    </div>
  );
}

/** A touch-sized dropdown, styled to match the rest of the bar. */
export function AddItemSelect({
  name,
  label,
  options,
  defaultValue,
  placeholderLabel,
}: {
  name: string;
  label: string;
  options: readonly string[];
  defaultValue: string;
  /**
   * Adds a blank leading option with an empty value, for fields where
   * "nothing chosen" is itself a valid answer — store, so far. Category and
   * location always default to a real value, so they leave this out.
   */
  placeholderLabel?: string;
}) {
  return (
    <select
      name={name}
      aria-label={label}
      defaultValue={defaultValue}
      className="min-h-10 min-w-0 flex-1 rounded-lg bg-surface-2 px-2 text-sm outline-none"
    >
      {placeholderLabel && <option value="">{placeholderLabel}</option>}
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}
