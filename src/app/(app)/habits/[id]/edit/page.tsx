import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChartNoAxesColumn } from "lucide-react";
import { BackLink } from "@/components/BackLink";
import { HabitForm } from "@/components/HabitForm";
import { buildHabitFormData } from "@/lib/habitFormData";
import { requireVerifiedUser } from "@/lib/dal";
import { manageHref, personParam, resolveManagePerson } from "@/lib/habitsManage";

// Reads the session, so it can never be cached.
export const dynamic = "force-dynamic";

export default async function EditHabitPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ person?: string }> }) {
  const user = await requireVerifiedUser();
  // A shared device (the wall tablet) can tick things off but never edit.
  if (user.isDevice) redirect("/habits");
  const { id } = await params;
  const { person } = await searchParams;
  // Any habit this login may edit, a kid's chore included for a parent, not only their own.
  const form = await buildHabitFormData({ userId: user.userId, role: user.role }, id);
  if (!form) notFound();
  const { people } = form;

  // Back and after-save return to the Manage list the habit was opened from (mission 89).
  const returnHref = manageHref(personParam(resolveManagePerson({ userId: user.userId, role: user.role }, person, people), user.userId));

  return (
    <div className="py-2" data-page-width="wide">
      <BackLink href={returnHref} label="Manage" />
      <Link
        href={`/habits/${id}`}
        className="mb-3 ml-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-accent"
      >
        <ChartNoAxesColumn aria-hidden="true" size={16} />
        See stats
      </Link>
      <h1 className="mb-4 text-2xl font-bold tracking-tight md:text-3xl">Edit habit</h1>
      <HabitForm
        people={people}
        viewerId={form.viewerId}
        canSetStars={form.canSetStars}
        thisWeekStart={form.thisWeekStart}
        nextWeekStart={form.nextWeekStart}
        returnHref={returnHref}
        privateHidden={form.privateHidden}
        initial={form.initial}
      />
    </div>
  );
}
