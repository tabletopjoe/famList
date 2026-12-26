import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/dal";
import { getUserWithLists } from "@/modules/admin/queries";
import { LIST_KIND_LABELS, type ListKind } from "@/modules/lists/types";

export default async function AdminUserListsPage({ params }: { params: Promise<{ userId: string }> }) {
  await requireAdmin();
  const { userId } = await params;
  const result = await getUserWithLists(userId);
  if (!result) notFound();
  const { user, lists } = result;

  return (
    <div className="space-y-4">
      <Link href="/admin" className="text-sm text-foreground/60 hover:text-foreground active:opacity-70">
        ← Admin
      </Link>
      <div>
        <h1 className="text-2xl font-semibold">{user.name}&apos;s lists</h1>
        <p className="text-sm text-foreground/60">
          {user.email} · {lists.length} {lists.length === 1 ? "list" : "lists"} · view only
        </p>
      </div>
      {lists.length === 0 ? (
        <p className="text-sm text-foreground/60">No lists yet.</p>
      ) : (
        <ul className="space-y-2">
          {lists.map((list) => (
            <li key={list.id}>
              <Link
                href={`/admin/users/${user.id}/lists/${list.id}`}
                className="block rounded-lg border border-foreground/15 bg-card-background px-4 py-1 active:opacity-60"
              >
                <p className="font-medium">{list.title}</p>
                <p className="text-sm text-foreground/60">
                  ({list._count.items}) {LIST_KIND_LABELS[list.kind as ListKind]}
                  {list.createdById !== user.id && ` · shared by ${list.createdBy.name}`}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
