// Categorías: las crea cada usuario. No hay una lista fija en el código ni en la base.

import type { CategoryKind } from "@/domain/types";
import type { CategoryInput, CategoryUpdateInput } from "@/lib/validation";
import { ensureId, NotFoundError, ValidationError } from "../errors";
import type { Db } from "../prisma";

export interface CategoryDTO {
  id: string;
  kind: CategoryKind;
  name: string;
  icon: string | null;
  color: string | null;
  archived: boolean;
}

export async function listCategories(
  db: Db,
  userId: string,
  { includeArchived = false } = {},
): Promise<CategoryDTO[]> {
  const rows = await db.category.findMany({
    where: { userId, ...(includeArchived ? {} : { archivedAt: null }) },
    orderBy: [{ kind: "asc" }, { name: "asc" }],
  });
  return rows.map(({ id, kind, name, icon, color, archivedAt }) => ({
    id,
    kind,
    name,
    icon,
    color,
    archived: archivedAt !== null,
  }));
}

const key = (kind: string, name: string) => `${kind}:${name.toLowerCase()}`;

/**
 * Crea varias categorías de una vez (la bienvenida). Si alguna ya existe con el mismo
 * nombre y tipo (sin importar mayúsculas), se omite en lugar de duplicarla.
 */
export async function createCategories(
  db: Db,
  userId: string,
  input: CategoryInput[],
): Promise<{ created: number }> {
  const existing = await db.category.findMany({
    where: { userId, archivedAt: null },
    select: { kind: true, name: true },
  });
  const seen = new Set(existing.map((c) => key(c.kind, c.name)));

  const fresh = input.filter((c) => {
    const k = key(c.kind, c.name);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  if (fresh.length === 0) return { created: 0 };

  const { count } = await db.category.createMany({
    data: fresh.map((c) => ({
      userId,
      kind: c.kind,
      name: c.name,
      icon: c.icon ?? null,
      color: c.color ?? null,
    })),
  });
  return { created: count };
}

async function nameTaken(
  db: Db,
  userId: string,
  kind: CategoryKind,
  name: string,
  exceptId?: string,
) {
  return db.category.findFirst({
    where: {
      userId,
      kind,
      archivedAt: null,
      name: { equals: name, mode: "insensitive" },
      ...(exceptId ? { id: { not: exceptId } } : {}),
    },
  });
}

const taken = () =>
  new ValidationError("You already have a category with that name", [
    { field: "name", message: "You already have a category with that name" },
  ]);

/** Una categoría desde los formularios (o desde la pantalla de categorías). */
export async function createCategory(
  db: Db,
  userId: string,
  input: CategoryInput,
): Promise<CategoryDTO> {
  if (await nameTaken(db, userId, input.kind, input.name)) throw taken();
  const row = await db.category.create({
    data: {
      userId,
      kind: input.kind,
      name: input.name,
      icon: input.icon ?? null,
      color: input.color ?? null,
    },
  });
  return {
    id: row.id,
    kind: row.kind,
    name: row.name,
    icon: row.icon,
    color: row.color,
    archived: false,
  };
}

export async function updateCategory(
  db: Db,
  userId: string,
  id: string,
  input: CategoryUpdateInput,
): Promise<void> {
  ensureId(id, "Category");
  const row = await db.category.findFirst({ where: { id, userId } });
  if (!row) throw new NotFoundError("Category");
  if (await nameTaken(db, userId, row.kind, input.name, id)) throw taken();
  await db.category.updateMany({
    where: { id, userId },
    data: { name: input.name, icon: input.icon ?? null },
  });
}

export async function setCategoryArchived(
  db: Db,
  userId: string,
  id: string,
  archived: boolean,
): Promise<void> {
  ensureId(id, "Category");
  const count = archived
    ? await db.$executeRaw`UPDATE "categories" SET "archived_at" = now()
        WHERE "id" = ${id}::uuid AND "user_id" = ${userId}::uuid`
    : (
        await db.category.updateMany({
          where: { id, userId },
          data: { archivedAt: null },
        })
      ).count;
  if (count === 0) throw new NotFoundError("Category");
}

/** Borrar solo si nunca se usó; si no, archivar (los movimientos viejos la conservan). */
export async function deleteCategory(
  db: Db,
  userId: string,
  id: string,
): Promise<void> {
  ensureId(id, "Category");
  const [transactions, recurring, budgets] = await Promise.all([
    db.transaction.count({ where: { userId, categoryId: id } }),
    db.recurringTemplate.count({ where: { userId, categoryId: id } }),
    db.budgetLine.count({ where: { userId, categoryId: id } }),
  ]);
  if (transactions + recurring + budgets > 0) {
    throw new ValidationError(
      "This category is in use. Archive it instead — your history keeps it.",
    );
  }
  const { count } = await db.category.deleteMany({ where: { id, userId } });
  if (count === 0) throw new NotFoundError("Category");
}
