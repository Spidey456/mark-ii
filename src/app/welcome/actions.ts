"use server";
// Acciones de la bienvenida. Cada una verifica la sesión (una Server Action es, en la
// práctica, un endpoint POST público) y valida con los mismos esquemas que la API.

import { redirect, unstable_rethrow } from "next/navigation";
import { accountInput, categoriesInput, profileInput } from "@/lib/validation";
import { currentUser } from "@/server/auth";
import { today } from "@/server/clock";
import { db } from "@/server/db";
import { NotFoundError, ValidationError } from "@/server/errors";
import { validate } from "@/server/responses";
import { createAccount } from "@/server/services/accounts";
import { createCategories } from "@/server/services/categories";
import {
  completeOnboarding,
  getProfile,
  saveProfile,
} from "@/server/services/profile";

export interface FormState {
  error: string | null;
  fields: Record<string, string>;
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
  if (error instanceof NotFoundError) {
    return { error: "Let's set up your profile first.", fields: {} };
  }
  console.error(error);
  return { error: "Something went wrong. Please try again.", fields: {} };
}

export async function saveProfileStep(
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
  redirect("/welcome/account");
}

export async function createAccountStep(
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
        // La fecha la pone el servidor, en la zona horaria del usuario.
        openedOn: await today(profile.timezone),
      }),
    );
  } catch (error) {
    unstable_rethrow(error);
    return toState(error);
  }
  redirect("/welcome/categories");
}

export async function saveCategoriesStep(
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
    await completeOnboarding(db, user.id);
  } catch (error) {
    unstable_rethrow(error);
    return toState(error);
  }
  redirect("/");
}

/** "Skip for now": la cuenta salta a categorías; categorías termina la bienvenida. */
export async function skipToCategories(): Promise<void> {
  await userOrRedirect();
  redirect("/welcome/categories");
}

export async function finishWelcome(): Promise<void> {
  const user = await userOrRedirect();
  const profile = await getProfile(db, user.id);
  if (!profile) redirect("/welcome"); // sin moneda no se puede usar la app
  await completeOnboarding(db, user.id);
  redirect("/");
}
