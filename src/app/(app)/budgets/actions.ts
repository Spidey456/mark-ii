"use server";
// Acciones de presupuestos. "Mes actual" sale de la zona horaria del usuario.

import { redirect, unstable_rethrow } from "next/navigation";
import type { FormState } from "@/lib/forms";
import { budgetInput } from "@/lib/validation";
import { currentMonth } from "@/server/clock";
import { db } from "@/server/db";
import {
  fields,
  jsonField,
  toFormState,
  userWithProfile,
  withNotice,
} from "@/server/forms";
import { validate } from "@/server/responses";
import {
  createBudget,
  deleteBudget,
  updateBudget,
} from "@/server/services/budgets";

function read(form: FormData) {
  return validate(budgetInput, {
    ...fields(form, "name", "period", "startsOn", "endsOn", "totalLimit"),
    lines: jsonField(form, "lines") ?? [],
  });
}

export async function createBudgetAction(
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const { userId, profile } = await userWithProfile();
  let id: string;
  try {
    ({ id } = await createBudget(
      db,
      userId,
      read(form),
      await currentMonth(profile.timezone),
    ));
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice(`/budgets/${id}`, "budget"));
}

export async function updateBudgetAction(
  id: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const { userId, profile } = await userWithProfile();
  let next: string;
  try {
    ({ id: next } = await updateBudget(
      db,
      userId,
      id,
      read(form),
      await currentMonth(profile.timezone),
    ));
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  // Si se creó una versión nueva, se va a ella.
  redirect(withNotice(`/budgets/${next}`, "updated"));
}

export async function deleteBudgetAction(id: string): Promise<FormState> {
  const { userId, profile } = await userWithProfile();
  try {
    await deleteBudget(db, userId, id, await currentMonth(profile.timezone));
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice("/budgets", "deleted"));
}
