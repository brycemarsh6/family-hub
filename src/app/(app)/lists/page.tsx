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

export default async function ListsPage() {
  const user = await requireVerifiedUser();
  const viewer = { userId: user.userId, role: user.role };
  // The read filters by viewer itself: a private list that is not theirs never leaves the server.
  const [lists, todoCounts] = await Promise.all([loadListsForViewer(viewer), loadTodoCounts(viewer)]);
  // On a wide screen the first list (the reader's order) is open on the right, with the URL still /lists.
  const first = lists[0] ? await loadListForViewer(viewer, lists[0].id) : null;

  return (
    <ListsSplit
      phone="left"
      left={
        <>
          <h1 className="mb-4 text-2xl font-bold tracking-tight">{LISTS_PAGE_TITLE}</h1>
          <ListsHome lists={lists} canUsePrivate={canUsePrivate(user.role)} activeId={first?.id} todoCounts={todoCounts} />
        </>
      }
      right={first && <QuickListView key={first.id} list={first} />}
    />
  );
}
