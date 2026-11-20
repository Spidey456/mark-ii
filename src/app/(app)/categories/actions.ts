"use server";
// Acciones de categorías (una a una). Elegir varias sugeridas vive en ../actions.ts.

import { redirect, unstable_rethrow } from "next/navigation";
import type { FormState } from "@/lib/forms";
import { categoryInput, categoryUpdateInput } from "@/lib/validation";
import { db } from "@/server/db";
import {
  fields,
  toFormState,
  userOrRedirect,
  withNotice,
} from "@/server/forms";
import { validate } from "@/server/responses";
import {
  createCategory,
  deleteCategory,
  setCategoryArchived,
  updateCategory,
} from "@/server/services/categories";

export async function createCategoryAction(
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await createCategory(
      db,
      user.id,
      validate(categoryInput, fields(form, "kind", "name", "icon")),
    );
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice("/categories", "category"));
}

export async function updateCategoryAction(
  id: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await updateCategory(
      db,
      user.id,
      id,
      validate(categoryUpdateInput, fields(form, "name", "icon")),
    );
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice("/categories", "updated"));
}

export async function archiveCategoryAction(
  id: string,
  archived: boolean,
): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await setCategoryArchived(db, user.id, id, archived);
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice("/categories", archived ? "archived" : "restored"));
}

export async function deleteCategoryAction(id: string): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await deleteCategory(db, user.id, id);
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice("/categories", "deleted"));
}
