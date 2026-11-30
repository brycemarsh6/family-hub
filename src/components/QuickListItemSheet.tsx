"use client";

import { useEffect, useState } from "react";
import { ITEM_NOTE_MAX, ITEM_TEXT_MAX } from "@/lib/lists/listRules";
import { CLOSE, EDIT_ITEM_TITLE, ITEM_LABEL, NOTE_LABEL, SAVE, SAVING } from "@/lib/listVocabulary";

/**
 * The item sheet: its name and an optional note, Save. Same bottom-sheet
 * shape as TitleSheet. `onSave` resolves with the server's error words or null
 * (saved: the sheet closes); an error stays on screen and the sheet stays open.
 */
export function QuickListItemSheet({
  text: initialText,
  note: initialNote,
  onSave,
  onClose,
}: {
  text: string;
  note: string | null;
  onSave: (fields: { text: string; note: string | null }) => Promise<string | null>;
  onClose: () => void;
}) {
  const [text, setText] = useState(initialText);
  const [note, setNote] = useState(initialNote ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const canSave = text.trim() !== "" && !pending;

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  async function handleSave() {
    if (!canSave) return;
    setPending(true);
    setError(null);
    const problem = await onSave({ text: text.trim(), note: note.trim() === "" ? null : note.trim() });
    if (problem === null) {
      onClose();
    } else {
      setPending(false);
      setError(problem);
    }
  }

  const field = "min-h-12 w-full rounded-xl bg-surface-2 px-4 text-base outline-none placeholder:text-muted";

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center">
      <button type="button" aria-label={CLOSE} onClick={onClose} className="absolute inset-0 bg-black/40" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={EDIT_ITEM_TITLE}
        className="relative flex w-full flex-col rounded-t-2xl bg-surface p-4 shadow-lg md:max-w-md md:rounded-2xl"
        style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
      >
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{EDIT_ITEM_TITLE}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={CLOSE}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-xl text-muted transition-colors hover:bg-surface-2"
          >
            ×
          </button>
        </div>

        <label className="mb-3 block text-sm text-muted">
          <span className="mb-1 block">{ITEM_LABEL}</span>
          <input
            type="text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={ITEM_TEXT_MAX}
            autoComplete="off"
            autoFocus
            className={`${field} text-fg`}
          />
        </label>

        <label className="mb-4 block text-sm text-muted">
          <span className="mb-1 block">{NOTE_LABEL}</span>
          <input
            type="text"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) handleSave();
            }}
            maxLength={ITEM_NOTE_MAX}
            autoComplete="off"
            className={`${field} text-fg`}
          />
        </label>

        {error && (
          <p role="alert" className="mb-4 rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={handleSave}
          disabled={!canSave}
          className="min-h-12 w-full rounded-xl bg-accent text-base font-semibold text-accent-fg transition-opacity active:opacity-80 disabled:opacity-50"
        >
          {pending ? SAVING : SAVE}
        </button>
      </div>
    </div>
  );
}
