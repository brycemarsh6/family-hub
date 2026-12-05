import { redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { HabitLookSettings } from "@/components/HabitLookSettings";
import { requireVerifiedUser } from "@/lib/dal";
import { NARROW_PAGE_CLASSES } from "@/lib/gridClasses";
import { HABIT_LOOK_WORDS, canChangeHabitLook } from "@/lib/habits/habitLook";
import { loadHouseholdLooks } from "@/lib/householdPeople";

// Reads the session, so it can never be cached.
export const dynamic = "force-dynamic";

/**
 * Each person's Habits look (mission 119). A kid may change no look, so a kid
 * is sent back to Settings; everyone else sees only the people
 * `canChangeHabitLook` allows (an adult: themselves; a parent, an admin or the
 * Tablet: everyone). The save action checks the same rule again.
 */
export default async function HabitsLookPage() {
  const user = await requireVerifiedUser();
  if (user.role === "kid") redirect("/settings");

  const everyone = await loadHouseholdLooks();
  const people = everyone.filter((person) => canChangeHabitLook({ userId: user.userId, role: user.role }, person));
  if (people.length === 0) redirect("/settings");
  const startId = people.find((person) => person.id === user.userId)?.id ?? people[0].id;

  return (
    <div className="py-2" data-page-width="wide">
      <div className={NARROW_PAGE_CLASSES}>
        <BackLink href="/settings" label="Settings" />

        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{HABIT_LOOK_WORDS.title}</h1>
        <p className="mt-1 text-sm text-muted">{HABIT_LOOK_WORDS.help}</p>

        <HabitLookSettings people={people.map(({ id, displayName, avatarColor, look }) => ({ id, displayName, avatarColor, look }))} startId={startId} />
      </div>
    </div>
  );
}
