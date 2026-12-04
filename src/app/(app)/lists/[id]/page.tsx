import { notFound } from "next/navigation";
import { ListsHome } from "@/components/ListsHome";
import { ListsSplit } from "@/components/ListsSplit";
import { QuickListView } from "@/components/QuickListView";
import { requireVerifiedUser } from "@/lib/dal";
import { canUsePrivate } from "@/lib/lists/access";
import { loadListForViewer, loadListsForViewer } from "@/lib/listsRead";
import { loadTodoCounts } from "@/lib/todoRead";
import { LISTS_PAGE_TITLE } from "@/lib/listVocabulary";

// Reads the session, so it can never be cached.
export const dynamic = "force-dynamic";

export default async function ListPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireVerifiedUser();
  const { id } = await params;
  const viewer = { userId: user.userId, role: user.role };
  // Null for a missing list and for a private one that is not the viewer's: the same 404.
  const [list, lists, todoCounts] = await Promise.all([
    loadListForViewer(viewer, id),
    loadListsForViewer(viewer),
    loadTodoCounts(viewer),
  ]);
  if (!list) notFound();

  return (
    <ListsSplit
      phone="right"
      left={
        <>
          {/* The page's h1 on a phone is the list's name, so this one only shows beside it. */}
          <h1 className="mb-4 text-2xl font-bold tracking-tight">{LISTS_PAGE_TITLE}</h1>
          <ListsHome lists={lists} canUsePrivate={canUsePrivate(user.role)} activeId={list.id} currentId={list.id} todoCounts={todoCounts} />
        </>
      }
      right={<QuickListView key={list.id} list={list} />}
    />
  );
}
