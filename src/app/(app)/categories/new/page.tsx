import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { IconArrowLeft } from "@/components/icons";
import { Skeleton } from "@/components/skeleton";
import { Card } from "@/components/ui";
import { CategoriesStep } from "@/components/welcome-steps";
import { CATEGORY_SUGGESTIONS } from "@/lib/suggestions";
import { db } from "@/server/db";
import { requireReadyUser } from "@/server/page";
import { listCategories } from "@/server/services/categories";
import { createCategoriesAction } from "../../actions";

export const metadata: Metadata = { title: "Categories" };

export default function NewCategoriesPage() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <Link
        href="/categories"
        className="-ml-2 inline-flex min-h-11 items-center gap-1.5 self-start rounded-full px-2 text-sm font-medium text-ink-2 hover:bg-surface-2"
      >
        <IconArrowLeft className="size-4" /> Categories
      </Link>
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">
          Suggested categories
        </h1>
        <p className="text-ink-2">
          Tap the ones that fit your life, or add your own.
        </p>
      </div>
      <Card>
        <Suspense fallback={<Skeleton />}>
          <Form />
        </Suspense>
      </Card>
    </div>
  );
}

async function Form() {
  const { user } = await requireReadyUser();
  // No volver a sugerir las que ya tiene.
  const mine = await listCategories(db, user.id);
  const taken = new Set(mine.map((c) => `${c.kind}:${c.name.toLowerCase()}`));
  const suggestions = CATEGORY_SUGGESTIONS.filter(
    (c) => !taken.has(`${c.kind}:${c.name.toLowerCase()}`),
  );
  return (
    <CategoriesStep action={createCategoriesAction} suggestions={suggestions} />
  );
}
