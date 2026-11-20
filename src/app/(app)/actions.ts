"use server";
// Acciones de las pantallas principales. Todas verifican la sesión y validan con Zod.

import { refresh } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { accountInput, categoriesInput, profileInput } from "@/lib/validation";
import { currentUser } from "@/server/auth";
import { today } from "@/server/clock";
import { db } from "@/server/db";
import { NotFoundError, ValidationError } from "@/server/errors";
import { safeReturn, withNotice } from "@/server/forms";
import { validate } from "@/server/responses";
import { createAccount } from "@/server/services/accounts";
import { createCategories } from "@/server/services/categories";
import { getProfile, saveProfile } from "@/server/services/profile";

export interface FormState {
  error: string | null;
  fields: Record<string, string>;
  saved?: boolean;
}

async function userOrRedirect() {
  const user = await currentUser();
  if (!user) redirect("/sign-in");
  return user;
}

function text(form: FormData, name: string) {
  const v = form.get(name);
  return typeof v === "string" ? v : undefined;
}

function toState(error: unknown): FormState {
  if (error instanceof ValidationError) {
    return {
      error: error.fields.length ? null : error.message,
      fields: Object.fromEntries(error.fields.map((f) => [f.field, f.message])),
    };
  }
  if (error instanceof NotFoundError)
    return { error: error.message, fields: {} };
  console.error(error);
  return { error: "Something went wrong. Please try again.", fields: {} };
}

export async function createAccountAction(
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    const profile = await getProfile(db, user.id);
    if (!profile) throw new NotFoundError("Profile");
    await createAccount(
      db,
      user.id,
      validate(accountInput, {
        name: text(form, "name"),
        type: text(form, "type"),
        initialBalance: text(form, "initialBalance") || "0",
        openedOn: await today(profile.timezone),
      }),
    );
  } catch (error) {
    unstable_rethrow(error);
    return toState(error);
  }
  redirect(withNotice(safeReturn(text(form, "back"), "/accounts"), "account"));
}

export async function updateProfileAction(
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await saveProfile(
      db,
      user.id,
      validate(profileInput, {
        displayName: text(form, "displayName"),
        currency: text(form, "currency"),
        timezone: text(form, "timezone"),
      }),
    );
  } catch (error) {
    unstable_rethrow(error);
    return toState(error);
  }
  refresh();
  return { error: null, fields: {}, saved: true };
}

export async function createCategoriesAction(
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    let picked: unknown = [];
    try {
      picked = JSON.parse(text(form, "categories") ?? "[]");
    } catch {
      throw new ValidationError("We couldn't read your selection. Try again.");
    }
    await createCategories(db, user.id, validate(categoriesInput, picked));
  } catch (error) {
    unstable_rethrow(error);
    return toState(error);
  }
  redirect(withNotice("/categories", "categories"));
}
