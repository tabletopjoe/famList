import "server-only";
import { db } from "@/lib/db";
import { visibleToUser } from "@/modules/lists/queries";

export function getAllUsers() {
  return db.user.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      mustChangePassword: true,
      createdAt: true,
    },
  });
}

/**
 * One user plus every list they can see: ones they created and ones shared
 * with them. Doesn't check the caller; pages using it must call
 * requireAdmin() first.
 */
export async function getUserWithLists(userId: string) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true } });
  if (!user) return null;
  const lists = await db.list.findMany({
    where: visibleToUser(userId),
    orderBy: [{ position: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      title: true,
      kind: true,
      createdById: true,
      createdBy: { select: { name: true } },
      _count: { select: { items: true } },
    },
  });
  return { user, lists };
}

/**
 * A list as userId would see it, for the read-only admin view. Null if that
 * user can't see it. Deliberately not getListWithItems: that one resets
 * stale shopping items as a side effect, and an admin looking shouldn't
 * change anything. Same caller requirement as getUserWithLists.
 */
export function getUserListForAdmin(userId: string, listId: string) {
  return db.list.findFirst({
    where: { id: listId, ...visibleToUser(userId) },
    select: {
      title: true,
      kind: true,
      createdBy: { select: { name: true } },
      items: {
        orderBy: [{ isDone: "asc" }, { position: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          label: true,
          quantity: true,
          notes: true,
          link: true,
          isDone: true,
          startDate: true,
          dueDate: true,
          person: true,
          category: { select: { name: true } },
          status: { select: { name: true } },
        },
      },
    },
  });
}
