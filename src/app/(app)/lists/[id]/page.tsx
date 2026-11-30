import { notFound } from "next/navigation";
import { QuickListView } from "@/components/QuickListView";
import { requireVerifiedUser } from "@/lib/dal";
import { loadListForViewer } from "@/lib/listsRead";

// Reads the session, so it can never be cached.
export const dynamic = "force-dynamic";

export default async function ListPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireVerifiedUser();
  const { id } = await params;
  const viewer = { userId: user.userId, role: user.role };
  // Null for a missing list and for a private one that is not the viewer's: the same 404.
  const list = await loadListForViewer(viewer, id);
  if (!list) notFound();

  return <QuickListView list={list} viewer={viewer} />;
}
