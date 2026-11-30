import { notFound, redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { GoalForm } from "@/components/GoalForm";
import { requireVerifiedUser } from "@/lib/dal";
import { householdToday } from "@/lib/assistant/today";
import { goalFormValuesOf } from "@/lib/goalFormValues";
import { loadGoal } from "@/lib/goalsRead";

export const dynamic = "force-dynamic";

const TITLE_LINK_MAX = 24;

export default async function EditGoalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireVerifiedUser();
  const today = householdToday(new Date())!;

  const goal = await loadGoal(id, { userId: user.userId, isDevice: user.isDevice }, today);
  if (!goal) notFound();
  if (!goal.canEdit) redirect("/plans/goals/" + id);

  const initial = goalFormValuesOf(goal);
  const label =
    goal.title.length > TITLE_LINK_MAX ? goal.title.slice(0, TITLE_LINK_MAX) + "…" : goal.title;

  return (
    <div className="py-2" data-page-width="wide">
      <BackLink href={"/plans/goals/" + id} label={label} />

      <h1 className="mb-4 text-2xl font-bold tracking-tight md:text-3xl">Edit goal</h1>

      <GoalForm mode="edit" goalId={id} initial={initial} today={today} />
    </div>
  );
}
