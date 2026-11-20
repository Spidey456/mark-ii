"use server";
// Acciones de metas de ahorro.

import { redirect, unstable_rethrow } from "next/navigation";
import type { FormState } from "@/lib/forms";
import { contributionInput, goalInput } from "@/lib/validation";
import { db } from "@/server/db";
import {
  fields,
  toFormState,
  userOrRedirect,
  withNotice,
} from "@/server/forms";
import { validate } from "@/server/responses";
import {
  addContribution,
  createGoal,
  deleteContribution,
  deleteGoal,
  setGoalArchived,
  updateGoal,
} from "@/server/services/goals";

function read(form: FormData) {
  return validate(
    goalInput,
    fields(
      form,
      "name",
      "icon",
      "targetAmount",
      "targetOn",
      "accountId",
      "description",
    ),
  );
}

export async function createGoalAction(
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await userOrRedirect();
  let id: string;
  try {
    ({ id } = await createGoal(db, user.id, read(form)));
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice(`/goals/${id}`, "goal"));
}

export async function updateGoalAction(
  id: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await updateGoal(db, user.id, id, read(form));
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice(`/goals/${id}`, "updated"));
}

export async function archiveGoalAction(
  id: string,
  archived: boolean,
): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await setGoalArchived(db, user.id, id, archived);
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice(`/goals/${id}`, archived ? "archived" : "restored"));
}

export async function deleteGoalAction(id: string): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await deleteGoal(db, user.id, id);
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice("/goals", "deleted"));
}

export async function contributeAction(
  goalId: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await addContribution(
      db,
      user.id,
      goalId,
      validate(
        contributionInput,
        fields(form, "direction", "amount", "occurredOn", "note", "clientRef"),
      ),
    );
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice(`/goals/${goalId}`, "contribution"));
}

export async function deleteContributionAction(id: string): Promise<FormState> {
  const user = await userOrRedirect();
  let goalId: string;
  try {
    ({ goalId } = await deleteContribution(db, user.id, id));
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice(`/goals/${goalId}`, "deleted"));
}
