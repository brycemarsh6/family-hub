import { requireVerifiedUser } from "@/lib/dal";

export default async function ListsPage() {
  await requireVerifiedUser();
  return (
    <div className="py-2">
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Lists</h1>
      <p className="mt-2 text-sm text-muted">Coming soon.</p>
    </div>
  );
}
