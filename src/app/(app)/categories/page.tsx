// Categorías del usuario: agregar, renombrar, archivar y (si nunca se usaron) borrar.

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CategoryRow, NewCategoryForm } from "@/components/manage-forms";
import { Skeleton } from "@/components/skeleton";
import { Card, Disclosure, PageHeader } from "@/components/ui";
import { db } from "@/server/db";
import { pageContext } from "@/server/page";
import { listCategories, type CategoryDTO } from "@/server/services/categories";
import {
  archiveCategoryAction,
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
} from "./actions";

export const metadata: Metadata = { title: "Categories" };

export default function CategoriesPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <PageHeader
        title="Categories"
        subtitle="Yours to name and organize."
        back={{ href: "/settings", label: "Settings" }}
      />
      <Suspense fallback={<Skeleton />}>
        <Categories />
      </Suspense>
    </div>
  );
}

function Group({ title, items }: { title: string; items: CategoryDTO[] }) {
  return (
    <Card className="flex flex-col gap-1">
      <h2 className="font-semibold">{title}</h2>
      {items.length === 0 ? (
        <p className="py-2 text-sm text-muted">None yet.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {items.map((c) => (
            <CategoryRow
              key={c.id}
              category={c}
              update={updateCategoryAction.bind(null, c.id)}
              archive={archiveCategoryAction.bind(null, c.id, !c.archived)}
              remove={deleteCategoryAction.bind(null, c.id)}
            />
          ))}
        </ul>
      )}
    </Card>
  );
}

async function Categories() {
  const ctx = await pageContext();
  const all = await listCategories(db, ctx.userId, { includeArchived: true });
  const active = all.filter((c) => !c.archived);
  const archived = all.filter((c) => c.archived);
  return (
    <>
      <Card className="flex flex-col gap-4">
        <h2 className="font-semibold">New category</h2>
        <NewCategoryForm key={ctx.clientRef} action={createCategoryAction} />
        <p className="text-sm text-muted">
          Want ideas?{" "}
          <Link href="/categories/new" className="font-medium text-accent">
            Pick from suggestions
          </Link>
        </p>
      </Card>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:items-start">
        <Group
          title="Money out"
          items={active.filter((c) => c.kind === "expense")}
        />
        <Group
          title="Money in"
          items={active.filter((c) => c.kind === "income")}
        />
      </div>
      {archived.length > 0 && (
        <Disclosure summary={`Archived (${archived.length})`}>
          <p className="mb-2 text-sm text-muted">
            Archived categories stay on old transactions but don&apos;t show up
            in forms. Ones never used can be deleted.
          </p>
          <ul className="flex flex-col divide-y divide-line">
            {archived.map((c) => (
              <CategoryRow
                key={c.id}
                category={c}
                update={updateCategoryAction.bind(null, c.id)}
                archive={archiveCategoryAction.bind(null, c.id, false)}
                remove={deleteCategoryAction.bind(null, c.id)}
              />
            ))}
          </ul>
        </Disclosure>
      )}
    </>
  );
}
