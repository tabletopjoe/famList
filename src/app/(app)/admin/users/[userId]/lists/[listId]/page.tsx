import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/dal";
import { getUserListForAdmin } from "@/modules/admin/queries";
import { formatDay } from "@/modules/lists/dates";
import { externalHref } from "@/modules/lists/externalHref";
import { isChecklistKind, LIST_KIND_LABELS, type ListKind } from "@/modules/lists/types";

export default async function AdminUserListPage({
  params,
}: {
  params: Promise<{ userId: string; listId: string }>;
}) {
  await requireAdmin();
  const { userId, listId } = await params;
  const list = await getUserListForAdmin(userId, listId);
  if (!list) notFound();
  const kind = list.kind as ListKind;

  return (
    <div className="space-y-4">
      <Link
        href={`/admin/users/${userId}`}
        className="text-sm text-foreground/60 hover:text-foreground active:opacity-70"
      >
        ← All their lists
      </Link>
      <div>
        <h1 className="break-words text-2xl font-semibold">{list.title}</h1>
        <p className="text-sm text-foreground/60">
          {LIST_KIND_LABELS[kind]} · owned by {list.createdBy.name} · {list.items.length}{" "}
          {list.items.length === 1 ? "item" : "items"} · view only
        </p>
      </div>
      {list.items.length === 0 ? (
        <p className="text-sm text-foreground/60">No items in this list.</p>
      ) : (
        <ul className="space-y-2">
          {list.items.map((item) => {
            const done = isChecklistKind(kind) && item.isDone;
            const details = [
              item.quantity,
              item.category?.name,
              ...(kind === "project"
                ? [
                    item.status?.name,
                    item.person,
                    item.startDate && `Starts ${formatDay(item.startDate)}`,
                    item.dueDate && `Due ${formatDay(item.dueDate)}`,
                  ]
                : []),
            ].filter(Boolean);
            return (
              <li
                key={item.id}
                className="space-y-1 rounded-lg border border-foreground/15 bg-card-background px-4 py-2 break-words"
              >
                <p className={done ? "text-foreground/50 line-through" : "font-medium"}>
                  {item.label}
                  {done && <span className="sr-only"> (checked off)</span>}
                </p>
                {details.length > 0 && <p className="text-sm text-foreground/60">{details.join(" · ")}</p>}
                {item.link && (
                  <a
                    href={externalHref(item.link)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block break-all text-sm underline"
                  >
                    {item.link}
                  </a>
                )}
                {item.notes && (
                  <details className="text-sm">
                    <summary className="cursor-pointer text-foreground/60">Notes</summary>
                    <p className="mt-1 whitespace-pre-wrap">{item.notes}</p>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
