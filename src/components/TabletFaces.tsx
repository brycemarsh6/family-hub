"use client";

import { Users } from "lucide-react";
import { AvatarBadge } from "@/components/AvatarBadge";
import { useTabletViewing } from "@/components/TabletViewingProvider";
import { TABLET_FACES_WORDS } from "@/lib/tabletFaces";

function firstName(displayName: string): string {
  return displayName.trim().split(/\s+/)[0] || displayName;
}

/** Everyone's circle: the Users icon on Sage, the same size as an AvatarBadge. */
function EveryoneBadge({ size }: { size: number }) {
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full bg-accent text-accent-fg"
      style={{ width: size, height: size }}
    >
      <Users aria-hidden="true" size={Math.round(size * 0.55)} />
    </span>
  );
}

/**
 * The small face on the bottom-right corner of a menu button: the viewed
 * person, none on Everyone. Put inside a `relative` button; the button's own
 * box does not change.
 */
export function TabletViewerBadge() {
  const viewing = useTabletViewing();
  const person = viewing?.faces.find((face) => face.id === viewing.viewingId);
  if (!person) return null;
  return (
    <AvatarBadge
      displayName={person.displayName}
      avatarColor={person.avatarColor}
      size={22}
      className="absolute -right-0.5 -bottom-0.5 ring-2 ring-bg"
    />
  );
}

/** " viewing as Emily" for a menu button's aria-label, or "" on Everyone and for every other login. */
export function useViewingAsLabel(): string {
  const viewing = useTabletViewing();
  const person = viewing?.faces.find((face) => face.id === viewing.viewingId);
  return person ? `, viewing as ${firstName(person.displayName)}` : "";
}

/**
 * The Tablet's "Who's viewing" buttons (mission 114), Everyone first. Two
 * looks over the same state: `header` is pill buttons in the dashboard's
 * wordmark header; `menu` is a heading over a 4-column grid at the top of the
 * side menu, and tapping a face also calls `onNavigate` (closes the drawer;
 * the page stays). Renders nothing for any login without the provider.
 */
export function TabletFaces({ look, onNavigate }: { look: "header" | "menu"; onNavigate?: () => void }) {
  const viewing = useTabletViewing();
  if (!viewing) return null;
  const { faces, viewingId, choose } = viewing;
  const entries = [{ id: null as string | null, name: TABLET_FACES_WORDS.everyone, person: null }, ...faces.map((person) => ({ id: person.id as string | null, name: firstName(person.displayName), person }))];

  if (look === "header") {
    return (
      <div role="group" aria-label={TABLET_FACES_WORDS.title} className="order-last flex w-full flex-wrap items-center gap-2 md:order-none md:ml-auto md:w-auto md:justify-end">
        <span aria-hidden="true" className="hidden text-sm font-medium text-muted md:inline">
          {TABLET_FACES_WORDS.title}
        </span>
        {entries.map((entry) => {
          const selected = entry.id === viewingId;
          return (
            <button
              key={entry.id ?? "everyone"}
              type="button"
              aria-pressed={selected}
              onClick={() => choose(entry.id)}
              className={`flex min-h-12 items-center gap-2 rounded-full border py-1 pr-4 pl-2 text-sm font-medium transition-colors active:opacity-80 ${
                selected ? "border-accent bg-accent-soft text-accent" : "border-line text-fg active:bg-surface-2"
              }`}
            >
              {entry.person ? <AvatarBadge displayName={entry.person.displayName} avatarColor={entry.person.avatarColor} size={32} /> : <EveryoneBadge size={32} />}
              {entry.name}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div role="group" aria-label={TABLET_FACES_WORDS.title} className="mb-4 border-b border-line pb-4">
      <p className="px-3 pb-1 text-xs font-semibold tracking-wide text-muted uppercase">{TABLET_FACES_WORDS.title}</p>
      <div className="grid grid-cols-4 gap-1">
        {entries.map((entry) => {
          const selected = entry.id === viewingId;
          return (
            <button
              key={entry.id ?? "everyone"}
              type="button"
              aria-pressed={selected}
              onClick={() => {
                choose(entry.id);
                onNavigate?.();
              }}
              className={`flex min-h-12 min-w-0 flex-col items-center gap-1 rounded-xl px-1 py-2 text-xs transition-colors active:bg-surface-2 ${
                selected ? "bg-accent-soft font-semibold text-accent" : "font-medium text-fg"
              }`}
            >
              {entry.person ? <AvatarBadge displayName={entry.person.displayName} avatarColor={entry.person.avatarColor} size={36} /> : <EveryoneBadge size={36} />}
              <span className="w-full truncate text-center">{entry.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
