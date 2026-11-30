"use client";

import { useEffect, useState } from "react";
import { Check, Lock } from "lucide-react";
import { ListGlyph, ListIconCircle } from "./ListIcon";
import { ToggleSwitch } from "./ToggleSwitch";
import { showsPrivateSwitch, type ListViewer } from "@/lib/lists/access";
import { LIST_COLORS, LIST_ICONS, listColorVar, type ListColor, type ListIcon } from "@/lib/lists/listLook";
import { LIST_NAME_MAX } from "@/lib/lists/listRules";
import {
  CANCEL,
  COLOR_LABEL,
  DONE,
  EDIT_LIST_TITLE,
  ICON_LABEL,
  LIST_COLOR_LABELS,
  LIST_ICON_LABELS,
  NAME_LABEL,
  NEW_LIST_TITLE,
  PRIVATE_HINT_OFF,
  PRIVATE_HINT_ON,
  PRIVATE_LABEL,
  SAVING,
} from "@/lib/listVocabulary";

/** What the sheet hands back. `isPrivate` is only present when the Private switch was shown. */
export type ListSheetFields = { name: string; color: ListColor; icon: ListIcon; isPrivate?: boolean };

/** The list being edited (null = a new list). */
export type ListSheetList = {
  name: string;
  color: ListColor;
  icon: ListIcon;
  isPrivate: boolean;
  createdById: string | null;
};

const LABEL = "text-sm font-semibold uppercase tracking-wide text-muted";

/**
 * The New list / Edit list sheet (one component): Cancel, a title and Done on
 * top, a big icon preview, the name, six colours, the icons, and Private for
 * a parent or admin on a new list or one they made (`showsPrivateSwitch`, the
 * same rule the server applies). `onSubmit` resolves with the server's error
 * words, or null when it saved; the sheet closes itself on null and shows the
 * words and stays open otherwise.
 */
export function QuickListSheet({
  list,
  viewer,
  onSubmit,
  onClose,
}: {
  list: ListSheetList | null;
  viewer: ListViewer;
  onSubmit: (fields: ListSheetFields) => Promise<string | null>;
  onClose: () => void;
}) {
  const [name, setName] = useState(list?.name ?? "");
  const [color, setColor] = useState<ListColor>(list?.color ?? "sage");
  const [icon, setIcon] = useState<ListIcon>(list?.icon ?? "list");
  const [isPrivate, setIsPrivate] = useState(list?.isPrivate ?? false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const showPrivate = showsPrivateSwitch(viewer, list);
  const title = list ? EDIT_LIST_TITLE : NEW_LIST_TITLE;
  const canSave = name.trim() !== "" && !pending;

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  async function handleDone() {
    if (!canSave) return;
    setPending(true);
    setError(null);
    const problem = await onSubmit({ name: name.trim(), color, icon, ...(showPrivate ? { isPrivate } : {}) });
    if (problem === null) {
      onClose();
    } else {
      setPending(false);
      setError(problem);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/40" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex max-h-[92vh] w-full flex-col gap-4 overflow-y-auto rounded-t-2xl bg-bg px-4 pt-2 shadow-lg md:max-w-md md:rounded-2xl"
        style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))" }}
      >
        <div className="flex min-h-12 items-center justify-between">
          <button type="button" onClick={onClose} className="min-h-12 pr-3 text-base text-accent active:opacity-70">
            {CANCEL}
          </button>
          <h2 className="text-base font-semibold">{title}</h2>
          <button
            type="button"
            onClick={handleDone}
            disabled={!canSave}
            className="min-h-12 pl-3 text-base font-semibold text-accent active:opacity-70 disabled:opacity-40"
          >
            {pending ? SAVING : DONE}
          </button>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
            {error}
          </p>
        )}

        <div className="flex flex-col items-center gap-4 rounded-2xl bg-surface px-4 py-5">
          <ListIconCircle icon={icon} color={color} size="lg" />
          <label className="w-full">
            <span className="sr-only">{NAME_LABEL}</span>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.nativeEvent.isComposing) handleDone();
              }}
              maxLength={LIST_NAME_MAX}
              autoComplete="off"
              autoFocus
              placeholder={NAME_LABEL}
              style={{ color: listColorVar(color) }}
              className="min-h-14 w-full rounded-xl bg-surface-2 px-4 text-center text-[1.375rem] font-bold outline-none placeholder:font-normal placeholder:text-muted"
            />
          </label>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl bg-surface px-4 py-4">
          <span className={LABEL}>{COLOR_LABEL}</span>
          <div className="grid grid-cols-6 justify-items-center gap-2">
            {LIST_COLORS.map((key) => (
              <button
                key={key}
                type="button"
                aria-label={LIST_COLOR_LABELS[key]}
                aria-pressed={color === key}
                onClick={() => setColor(key)}
                style={{ background: listColorVar(key) }}
                className={`flex h-11 w-11 items-center justify-center rounded-full text-list-ink ${
                  color === key ? "ring-[3px] ring-fg ring-offset-2 ring-offset-surface" : ""
                }`}
              >
                {color === key && <Check aria-hidden="true" size={20} />}
              </button>
            ))}
          </div>

          <span className={`${LABEL} mt-2`}>{ICON_LABEL}</span>
          <div className="grid grid-cols-4 justify-items-center gap-2">
            {LIST_ICONS.map((key) => (
              <button
                key={key}
                type="button"
                aria-label={LIST_ICON_LABELS[key]}
                aria-pressed={icon === key}
                onClick={() => setIcon(key)}
                className={`flex h-11 w-11 items-center justify-center rounded-full bg-surface-2 text-fg ${
                  icon === key ? "ring-[3px] ring-fg ring-offset-2 ring-offset-surface" : ""
                }`}
              >
                <ListGlyph icon={key} size={20} />
              </button>
            ))}
          </div>
        </div>

        {showPrivate && (
          <div className="flex items-center gap-3 rounded-2xl bg-surface py-1 pr-2 pl-4">
            <Lock aria-hidden="true" size={20} className="shrink-0 text-fg" />
            <span className="flex min-h-14 flex-1 flex-col justify-center">
              <span className="text-base">{PRIVATE_LABEL}</span>
              <span className="text-sm text-muted">{isPrivate ? PRIVATE_HINT_ON : PRIVATE_HINT_OFF}</span>
            </span>
            <ToggleSwitch checked={isPrivate} onChange={setIsPrivate} label={PRIVATE_LABEL} />
          </div>
        )}
      </div>
    </div>
  );
}
