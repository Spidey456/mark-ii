// Categorías: las crea cada usuario. No hay una lista fija en el código ni en la base.

import type { CategoryKind } from "@/domain/types";
import type { CategoryInput } from "@/lib/validation";
import type { Db } from "../prisma";

export interface CategoryDTO {
  id: string;
  kind: CategoryKind;
  name: string;
  icon: string | null;
  color: string | null;
}

export async function listCategories(
  db: Db,
  userId: string,
): Promise<CategoryDTO[]> {
  const rows = await db.category.findMany({
    where: { userId, archivedAt: null },
    orderBy: [{ kind: "asc" }, { name: "asc" }],
  });
  return rows.map(({ id, kind, name, icon, color }) => ({
    id,
    kind,
    name,
    icon,
    color,
  }));
}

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
  const key = (kind: string, name: string) => `${kind}:${name.toLowerCase()}`;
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
