"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Check, Search } from "lucide-react";
import { HabitPicture } from "./HabitPicture";
import { HABIT_NO_PICTURE, habitPictureLabel, toHabitPicture, type HabitPictureId } from "@/lib/habits/habitPictures";
import { matchPicture, pictureToSave, searchHabitPictures } from "@/lib/habits/pictureFor";
import type { HabitKind } from "@/lib/habitVocabulary";

const TILE_GRID = "grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2";

/** One choice: a picture (or the outline icon for No picture) over its label; the picked one is ringed with a check. */
function Tile({
  label,
  picked,
  badge,
  onPick,
  children,
}: {
  label: string;
  picked: boolean;
  badge?: string;
  onPick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={picked}
      onClick={onPick}
      className={`relative flex min-h-[5.5rem] flex-col items-center justify-start gap-1 rounded-xl p-2 text-center text-xs font-medium text-fg transition-colors active:bg-surface-2 ${
        picked ? "border-2 border-accent bg-accent-soft" : "border border-line bg-surface"
      }`}
    >
      {picked && <Check aria-hidden="true" size={14} className="absolute right-1 top-1 text-accent" />}
      {children}
      <span className="line-clamp-3 w-full">{label}</span>
      {badge && <span className="rounded-full bg-accent-soft px-2 text-[0.6875rem] font-semibold text-accent">{badge}</span>}
    </button>
  );
}

/**
 * The picker's body: search, then "For <name>" (the suggested picture and No
 * picture, plus Current when the pick is neither), then the 16 groups. `value` is the form's saved value (null =
 * follow the name, an id, or "none"); while it is null the ring follows the
 * name's match. Tapping the suggested picture, or the group tile equal to it,
 * sets null so a rename keeps following the name. The form owns the state.
 */
function PickerBody({
  title,
  icon,
  kind,
  value,
  onChange,
  header,
}: {
  title: string;
  icon: string | null;
  kind: HabitKind;
  value: string | null;
  onChange: (next: string | null) => void;
  header: React.ReactNode;
}) {
  const [query, setQuery] = useState("");
  const suggested = matchPicture(title);
  const ringed = value === null ? suggested : value;
  const name = title.trim() || "this habit";
  const groups = searchHabitPictures(query);
  const searching = query.trim() !== "";
  // A picked picture that is not the suggestion gets its own tile up top.
  const current = value !== null && value !== HABIT_NO_PICTURE && value !== suggested ? toHabitPicture(value) : null;
  const noPictureTile = (
    <Tile label="No picture" picked={value === HABIT_NO_PICTURE} onPick={() => onChange(HABIT_NO_PICTURE)}>
      <HabitPicture picture={HABIT_NO_PICTURE} title={title} icon={icon} kind={kind} size={40} />
    </Tile>
  );

  function pick(id: HabitPictureId) {
    onChange(pictureToSave(title, id));
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky -top-4 z-10 -mx-4 flex flex-col gap-3 bg-surface px-4 pb-2 pt-5">
      {header}
      <label className="relative block">
        <span className="sr-only">Search pictures</span>
        <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" size={18} />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search pictures"
          className="min-h-12 w-full rounded-xl border border-line bg-surface pl-11 pr-3.5 text-base text-fg"
        />
      </label>
      </div>

      {!searching && (
        <section aria-label={`For “${name}”`} className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">{`For “${name}”`}</h3>
          <div className={TILE_GRID}>
            {suggested && (
              <Tile label={habitPictureLabel(suggested)} picked={value === null || value === suggested} badge="Suggested" onPick={() => onChange(null)}>
                <HabitPicture picture={suggested} title={title} icon={icon} kind={kind} size={40} />
              </Tile>
            )}
            {current && current !== HABIT_NO_PICTURE && (
              <Tile label={habitPictureLabel(current)} picked badge="Current" onPick={() => pick(current)}>
                <HabitPicture picture={current} title={title} icon={icon} kind={kind} size={40} />
              </Tile>
            )}
            {noPictureTile}
          </div>
        </section>
      )}

      {groups.length === 0 && (
        <div className="flex flex-col gap-3 py-4">
          <p className="text-center text-sm text-muted">{`No pictures match “${query.trim()}”. Try another word, or pick No picture.`}</p>
          <div className="mx-auto grid w-[5.5rem]">{noPictureTile}</div>
        </div>
      )}

      {groups.map(({ group, pictures }) => (
        <section key={group} aria-label={group} className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">{group}</h3>
          <div className={TILE_GRID}>
            {pictures.map((p) => (
              <Tile key={p.id} label={p.label} picked={ringed === p.id} onPick={() => pick(p.id)}>
                <HabitPicture picture={p.id} title={title} icon={icon} kind={kind} size={40} />
              </Tile>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/**
 * "Pick a picture" for the habit form. Two shapes, one body. On a page it is
 * a house sheet (bottom sheet on phones, centered dialog from `md`: dim,
 * Escape and Done close, focus moves in and returns to the Change button).
 * With `inline` (the form already sits in a sheet, so a second modal is not
 * allowed) it takes the form's view in place with a Done row; Escape then
 * returns to the form instead of closing the outer sheet.
 */
export function HabitPicturePicker({
  title,
  icon,
  kind,
  value,
  onChange,
  onClose,
  inline,
  returnFocusRef,
}: {
  title: string;
  icon: string | null;
  kind: HabitKind;
  value: string | null;
  onChange: (next: string | null) => void;
  onClose: () => void;
  inline: boolean;
  /** The Change button: focus goes back to it when the picker closes. */
  returnFocusRef: RefObject<HTMLElement | null>;
}) {
  const frameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const back = returnFocusRef.current;
    frameRef.current?.focus({ preventScroll: true });
    frameRef.current?.scrollIntoView({ block: "start" });
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      // Capture phase and stopped here, so an outer sheet's own Escape listener never sees this keypress.
      event.stopImmediatePropagation();
      onClose();
    }
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      back?.focus();
    };
  }, [onClose, returnFocusRef]);

  const header = (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-lg font-semibold">Pick a picture</h2>
      <button
        type="button"
        onClick={onClose}
        className="flex min-h-12 items-center justify-center rounded-full bg-accent px-5 text-sm font-semibold text-accent-fg"
      >
        Done
      </button>
    </div>
  );
  const body = <PickerBody title={title} icon={icon} kind={kind} value={value} onChange={onChange} header={header} />;

  if (inline) {
    return (
      <div ref={frameRef} tabIndex={-1} role="group" aria-label="Pick a picture" className="flex min-h-[90vh] scroll-mt-4 flex-col gap-4 outline-none focus-visible:!outline-none">
        {body}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/40" />
      <div
        ref={frameRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Pick a picture"
        className="relative flex h-[85vh] w-full flex-col gap-4 overflow-y-auto rounded-t-2xl bg-surface p-4 shadow-lg outline-none focus-visible:!outline-none md:h-[80vh] md:max-w-2xl md:rounded-2xl"
        style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
      >
        {body}
      </div>
    </div>
  );
}
