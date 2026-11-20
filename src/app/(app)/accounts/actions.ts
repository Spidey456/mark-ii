"use server";
// Acciones de cuentas: editar, archivar y borrar (crear vive en ../actions.ts).

import { redirect, unstable_rethrow } from "next/navigation";
import type { FormState } from "@/lib/forms";
import { accountInput } from "@/lib/validation";
import { db } from "@/server/db";
import {
  fields,
  toFormState,
  userOrRedirect,
  withNotice,
} from "@/server/forms";
import { validate } from "@/server/responses";
import {
  deleteAccount,
  setAccountArchived,
  updateAccount,
} from "@/server/services/accounts";

export async function updateAccountAction(
  id: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    const f = fields(
      form,
      "name",
      "type",
      "initialBalance",
      "openedOn",
      "description",
    );
    await updateAccount(
      db,
      user.id,
      id,
      validate(accountInput, { ...f, initialBalance: f.initialBalance || "0" }),
    );
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice(`/accounts/${id}`, "updated"));
}

export async function archiveAccountAction(
  id: string,
  archived: boolean,
): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await setAccountArchived(db, user.id, id, archived);
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice(`/accounts/${id}`, archived ? "archived" : "restored"));
}

export async function deleteAccountAction(id: string): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await deleteAccount(db, user.id, id);
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice("/accounts", "deleted"));
}
