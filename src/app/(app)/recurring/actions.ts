"use server";
// Acciones de recurrentes: crear, editar, pausar, borrar, registrar y saltar ocurrencias.

import { redirect, unstable_rethrow } from "next/navigation";
import type { FormState } from "@/lib/forms";
import { recordOccurrenceInput, recurringInput } from "@/lib/validation";
import { db } from "@/server/db";
import {
  fields,
  safeReturn,
  toFormState,
  userOrRedirect,
  withNotice,
} from "@/server/forms";
import { validate } from "@/server/responses";
import {
  createRecurring,
  deleteRecurring,
  recordOccurrence,
  setRecurringPaused,
  skipOccurrence,
  updateRecurring,
} from "@/server/services/recurring";

function read(form: FormData) {
  return validate(
    recurringInput,
    fields(
      form,
      "kind",
      "description",
      "amount",
      "accountId",
      "categoryId",
      "frequency",
      "startOn",
    ),
  );
}

export async function createRecurringAction(
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await createRecurring(db, user.id, read(form));
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice("/recurring", "recurring"));
}

export async function updateRecurringAction(
  id: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await updateRecurring(db, user.id, id, read(form));
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice(`/recurring/${id}`, "updated"));
}

export async function pauseRecurringAction(
  id: string,
  paused: boolean,
): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await setRecurringPaused(db, user.id, id, paused);
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice(`/recurring/${id}`, paused ? "paused" : "resumed"));
}

export async function deleteRecurringAction(id: string): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await deleteRecurring(db, user.id, id);
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice("/recurring", "deleted"));
}

export async function recordOccurrenceAction(
  id: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await recordOccurrence(
      db,
      user.id,
      id,
      validate(
        recordOccurrenceInput,
        fields(
          form,
          "occurrenceOn",
          "amount",
          "occurredOn",
          "accountId",
          "clientRef",
        ),
      ),
    );
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  const back = fields(form, "back").back;
  if (back) redirect(withNotice(safeReturn(back), "recorded"));
  redirect(withNotice(`/recurring/${id}`, "recorded"));
}

export async function skipOccurrenceAction(
  id: string,
  occurrenceOn: string,
  back: string | null,
): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await skipOccurrence(db, user.id, id, occurrenceOn);
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  if (back) redirect(withNotice(safeReturn(back), "skipped"));
  redirect(withNotice(`/recurring/${id}`, "skipped"));
}
