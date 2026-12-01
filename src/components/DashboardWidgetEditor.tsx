"use client";

import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import DashboardWidgetGallery from "./DashboardWidgetGallery";
import { Segmented } from "./HabitFormFields";
import { ListIconCircle } from "./ListIcon";
import { ToggleSwitch } from "./ToggleSwitch";
import type { DashboardWidget } from "@/lib/dashboardLayout";
import { widgetStyleOf } from "@/lib/dashboardLayout";
import { calendarOptionsOf, listsOptionsOf } from "@/lib/dashboardWidgetOptions";
import type { DashboardWidgetOptions } from "@/lib/dashboardWidgetOptions";
import {
  CALENDAR_WIDGET_WORDS,
  DASHBOARD_PICKER_LABELS,
  DASHBOARD_WIDGET_WORDS,
  isPickableWidget,
  kindHasStyles,
} from "@/lib/dashboardWidgets";
import type { WidgetSize, WidgetStyle } from "@/lib/dashboardWidgets";
import { LISTS_WIDGET_WORDS, TODO_TITLE } from "@/lib/listVocabulary";
import { listColorVar } from "@/lib/lists/listLook";
import { TODO_CHOICE, resolveTileList } from "@/lib/lists/listsTile";
import type { ListChoice } from "@/lib/lists/listsTile";

/**
 * The edit view inside the Customize sheet for one widget (decisions 204,
 * 206): a back control, the widget's name (the row name, so "Habits 2" is called the same everywhere), the Size and style gallery (a tap saves both at
 * once), the Calendar's Options (switches and a Days strip, each saved at
 * once), "Pick" for the kinds that have picks, and "Remove widget" (one tap,
 * no confirmation). A body for the sheet, not a sheet of its own, and it holds
 * no state: every tap is handed up and the dashboard saves it.
 */
export default function DashboardWidgetEditor({
  widget,
  name,
  onLook,
  onOptions,
  onPick,
  onRemove,
  onBack,
  onClose,
  listChoices = [],
}: {
  widget: DashboardWidget;
  /** The row name from widgetRowNames. */
  name: string;
  onLook: (size: WidgetSize, style?: WidgetStyle) => void;
  onOptions: (patch: DashboardWidgetOptions) => void;
  onPick: () => void;
  onRemove: () => void;
  onBack: () => void;
  onClose: () => void;
  /** The lists the viewer can see, for a Lists widget's "Shows". */
  listChoices?: ListChoice[];
}) {
  return (
    <>
      <div className="mb-2 flex items-center gap-1">
        <button
          type="button"
          onClick={onBack}
          aria-label={DASHBOARD_WIDGET_WORDS.backToCustomize}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-fg transition-colors active:bg-surface-2"
        >
          <ChevronLeft aria-hidden="true" size={22} />
        </button>
        <h2 className="min-w-0 flex-1 truncate text-lg font-semibold">{name}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex h-11 w-11 items-center justify-center rounded-lg text-xl text-muted transition-colors hover:bg-surface-2"
        >
          ×
        </button>
      </div>

      <h3 className="mt-2 mb-1 px-3 text-sm font-semibold uppercase tracking-wide text-muted">
        {kindHasStyles(widget.kind) ? DASHBOARD_WIDGET_WORDS.sizeAndStyle : DASHBOARD_WIDGET_WORDS.size}
      </h3>
      <DashboardWidgetGallery
        kind={widget.kind}
        selected={widget.size}
        selectedStyle={widgetStyleOf(widget)}
        onSelect={onLook}
      />

      {widget.kind === "calendar" && <CalendarOptions widget={widget} onOptions={onOptions} />}

      {widget.kind === "lists" && <ListsShows widget={widget} listChoices={listChoices} onOptions={onOptions} />}

      {isPickableWidget(widget.kind) && (
        <button
          type="button"
          onClick={onPick}
          className="mt-3 flex h-12 w-full items-center justify-between rounded-xl border border-line px-4 text-base font-medium text-fg transition-colors active:bg-surface-2"
        >
          {DASHBOARD_PICKER_LABELS.pick}
          <ChevronRight aria-hidden="true" size={18} className="text-muted" />
        </button>
      )}

      <button
        type="button"
        onClick={onRemove}
        className="mt-3 flex h-12 w-full items-center justify-center rounded-xl border border-line text-base font-medium text-danger transition-colors active:bg-surface-2"
      >
        {DASHBOARD_WIDGET_WORDS.removeWidget}
      </button>
    </>
  );
}

/** The Lists widget's "Shows": To-do or one list the viewer can see; a tap saves at once. A deleted or hidden list shows To-do selected. */
function ListsShows({
  widget,
  listChoices,
  onOptions,
}: {
  widget: DashboardWidget;
  listChoices: ListChoice[];
  onOptions: (patch: DashboardWidgetOptions) => void;
}) {
  const selected = resolveTileList(
    listsOptionsOf(widget).list,
    listChoices.map((l) => l.id),
  );
  const rows = [
    {
      id: TODO_CHOICE,
      name: TODO_TITLE,
      circle: (
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-list-ink"
          style={{ background: listColorVar("sage") }}
        >
          <Check aria-hidden="true" size={18} />
        </span>
      ),
    },
    ...listChoices.map((l) => ({
      id: l.id,
      name: l.name,
      circle: <ListIconCircle icon={l.icon} color={l.color} />,
    })),
  ];
  return (
    <>
      <h3 className="mt-4 mb-1 px-3 text-sm font-semibold uppercase tracking-wide text-muted">
        {LISTS_WIDGET_WORDS.shows}
      </h3>
      <div className="flex flex-col gap-1">
        {rows.map((row) => (
          <button
            key={row.id}
            type="button"
            aria-pressed={row.id === selected}
            onClick={() => onOptions({ list: row.id })}
            className="flex min-h-14 w-full items-center gap-3 rounded-xl px-3 text-left transition-colors active:bg-surface-2"
          >
            {row.circle}
            <span className="min-w-0 flex-1 truncate text-base font-medium text-fg">{row.name}</span>
            {row.id === selected && <Check aria-hidden="true" size={20} className="shrink-0 text-accent" />}
          </button>
        ))}
      </div>
    </>
  );
}

/** The Calendar widget's Options (decisions 235, 238): two switches, and Days only while Extra large. */
function CalendarOptions({
  widget,
  onOptions,
}: {
  widget: DashboardWidget;
  onOptions: (patch: DashboardWidgetOptions) => void;
}) {
  const options = calendarOptionsOf(widget);
  const rows = [
    { key: "tasksOnly", label: CALENDAR_WIDGET_WORDS.tasksOnly, checked: options.tasksOnly },
    { key: "wholeDay", label: CALENDAR_WIDGET_WORDS.wholeDay, checked: options.wholeDay },
  ] as const;
  return (
    <>
      <h3 className="mt-4 mb-1 px-3 text-sm font-semibold uppercase tracking-wide text-muted">
        {CALENDAR_WIDGET_WORDS.options}
      </h3>
      {rows.map((row) => (
        <div key={row.key} className="flex min-h-14 items-center justify-between gap-3 rounded-xl px-3">
          <span className="min-w-0 text-base font-medium text-fg">{row.label}</span>
          <ToggleSwitch checked={row.checked} label={row.label} onChange={(next) => onOptions({ [row.key]: next })} />
        </div>
      ))}
      {widget.size === "xl" && (
        <div className="mt-1 px-3">
          <p className="mb-1 text-base font-medium text-fg">{CALENDAR_WIDGET_WORDS.days}</p>
          <Segmented
            label={CALENDAR_WIDGET_WORDS.days}
            value={String(options.days) as "3" | "7"}
            options={[
              { key: "3", label: CALENDAR_WIDGET_WORDS.days3 },
              { key: "7", label: CALENDAR_WIDGET_WORDS.days7 },
            ]}
            onChange={(next) => onOptions({ days: next === "7" ? 7 : 3 })}
          />
        </div>
      )}
    </>
  );
}
