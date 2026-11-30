import { ListsHome } from "@/components/ListsHome";
import { requireVerifiedUser } from "@/lib/dal";
import { loadListsForViewer } from "@/lib/listsRead";
import { LISTS_PAGE_TITLE } from "@/lib/listVocabulary";

// Reads the session, so it can never be cached.
export const dynamic = "force-dynamic";

export default async function ListsPage() {
  const user = await requireVerifiedUser();
  const viewer = { userId: user.userId, role: user.role };
  // The read filters by viewer itself: a private list that is not theirs never leaves the server.
  const lists = await loadListsForViewer(viewer);

  return (
    <div className="py-2">
      <h1 className="mb-4 text-2xl font-bold tracking-tight md:text-3xl">{LISTS_PAGE_TITLE}</h1>
      <ListsHome lists={lists} viewer={viewer} />
    </div>
  );
}
