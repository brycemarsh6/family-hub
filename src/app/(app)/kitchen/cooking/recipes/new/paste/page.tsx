import { BackLink } from "@/components/BackLink";
import { requireVerifiedUser } from "@/lib/dal";
import { PasteImportForm } from "@/components/PasteImportForm";

export default async function PasteImportPage({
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
      <PasteImportForm
        cookbookId={cookbookId}
        header={
          <>
            <BackLink href={backHref} label="Add recipe" />

            <h1 className="mb-1 text-2xl font-bold tracking-tight md:text-3xl">
              Paste text
            </h1>
            <p className="mb-4 text-sm text-muted">
              Paste the whole page — life story, ads, and all. We&apos;ll pull out
              just the recipe for you to review before saving.
            </p>
          </>
        }
      />
    </div>
  );
}
