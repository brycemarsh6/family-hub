import { BackLink } from "@/components/BackLink";
import { requireVerifiedUser } from "@/lib/dal";
import { RecipeForm } from "@/components/RecipeForm";
import { createRecipe } from "@/app/actions/recipes";

export default async function ManualNewRecipePage({
  searchParams,
}: {
  searchParams: Promise<{ cookbookId?: string }>;
}) {
  await requireVerifiedUser();
  const { cookbookId } = await searchParams;
  const backHref = cookbookId
    ? `/kitchen/cooking/recipes/new?cookbookId=${cookbookId}`
    : "/kitchen/cooking/recipes/new";

  return (
    <div className="py-2" data-page-width="wide">
      <BackLink href={backHref} label="Add recipe" />

      <h1 className="mb-4 text-2xl font-bold tracking-tight md:text-3xl">
        New recipe
      </h1>

      <RecipeForm
        action={createRecipe}
        submitLabel="Save recipe"
        cookbookId={cookbookId}
      />
    </div>
  );
}
