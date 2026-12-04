"use client";

import Link from "next/link";
import { Users, User } from "lucide-react";
import { FilterSheetFrame } from "./FilterSheetFrame";
import { HabitFilterChips, type HabitFilterOption } from "./HabitFilterChips";
import { PeopleFilterSection, type FilterPerson } from "./PeopleFilterSection";
import { ToggleSwitch } from "./ToggleSwitch";
import { HABITS_VIEW_LABELS, HABIT_FILTER_LABELS } from "@/lib/habitVocabulary";

const GROUP_LABEL = "mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted";

/**
 * The Filter sheet (mission 53, decision 261): Show (Mine / Whole family, links
 * that keep the day), Time of day, the Together only switch, and People (Whole
 * family only). It narrows what both views show and changes nothing saved.
 * The frame is `RadioSheet`'s (a bottom sheet, centred from `md`, Escape or the
 * backdrop closes); it holds several kinds of control, so it is not a
 * `RadioSheet`. Render it outside any container.
 */
export function HabitFilterSheet({
  family,
  showViews,
  mineHref,
  familyHref,
  timeOptions,
  timeValue,
  onTime,
  togetherOnly,
  onTogetherOnly,
  people,
  hiddenPeople,
  onTogglePerson,
  onClose,
}: {
  family: boolean;
  /** False on the wall tablet: it has no Mine view to switch to. */
  showViews: boolean;
  mineHref: string;
  familyHref: string;
  /** All plus the times of day present; hidden when there is only All. */
  timeOptions: HabitFilterOption[];
  timeValue: string;
  onTime: (key: string) => void;
  togetherOnly: boolean;
  onTogetherOnly: (on: boolean) => void;
  /** Whole family only. */
  people: FilterPerson[];
  hiddenPeople: string[];
  onTogglePerson: (id: string) => void;
  onClose: () => void;
}) {
  const views = [
    { key: "mine", label: HABITS_VIEW_LABELS.mine, href: mineHref, icon: User, on: !family },
    { key: "family", label: HABITS_VIEW_LABELS.family, href: familyHref, icon: Users, on: family },
  ] as const;

  return (
    <FilterSheetFrame title={HABIT_FILTER_LABELS.title} onClose={onClose}>
      {showViews && (
        <section>
          <h3 className={GROUP_LABEL}>{HABIT_FILTER_LABELS.show}</h3>
          <div className="flex gap-2">
            {views.map(({ key, label, href, icon: Icon, on }) => (
              <Link
                key={key}
                href={href}
                replace
                scroll={false}
                onClick={onClose}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors ${
                  on ? "border-accent bg-accent text-accent-fg" : "border-line bg-surface text-muted"
                }`}
              >
                <Icon aria-hidden="true" size={16} />
                {label}
              </Link>
            ))}
          </div>
        </section>
      )}

      {timeOptions.length > 1 && (
        <section>
          <h3 className={GROUP_LABEL}>{HABIT_FILTER_LABELS.timeOfDay}</h3>
          <HabitFilterChips options={timeOptions} value={timeValue} onChange={onTime} className="" />
        </section>
      )}

      <section className="flex items-center justify-between gap-3">
        <h3 className="text-base font-medium">{HABIT_FILTER_LABELS.togetherOnly}</h3>
        <ToggleSwitch checked={togetherOnly} onChange={onTogetherOnly} label={HABIT_FILTER_LABELS.togetherOnly} />
      </section>

      {family && people.length > 0 && (
        <PeopleFilterSection people={people} hiddenPeople={hiddenPeople} onTogglePerson={onTogglePerson} />
      )}
    </FilterSheetFrame>
  );
}
