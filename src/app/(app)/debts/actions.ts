"use server";
// Acciones de deudas. Los PAGOS se registran con createTransactionAction (son gastos).

import { redirect, unstable_rethrow } from "next/navigation";
import type { FormState } from "@/lib/forms";
import { debtAdjustmentInput, debtInput } from "@/lib/validation";
import { db } from "@/server/db";
import {
  fields,
  toFormState,
  userOrRedirect,
  withNotice,
} from "@/server/forms";
import { validate } from "@/server/responses";
import {
  addDebtCharge,
  createDebt,
  deleteDebt,
  deleteDebtCharge,
  setDebtClosed,
  updateDebt,
} from "@/server/services/debts";

function read(form: FormData) {
  return validate(
    debtInput,
    fields(
      form,
      "name",
      "type",
      "originalAmount",
      "openingBalance",
      "openedOn",
      "interestRate",
      "paymentFrequency",
      "dueOn",
      "minimumPayment",
      "notes",
    ),
  );
}

export async function createDebtAction(
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await userOrRedirect();
  let id: string;
  try {
    ({ id } = await createDebt(db, user.id, read(form)));
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice(`/debts/${id}`, "debt"));
}

export async function updateDebtAction(
  id: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await updateDebt(db, user.id, id, read(form));
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice(`/debts/${id}`, "updated"));
}

export async function closeDebtAction(
  id: string,
  closed: boolean,
): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await setDebtClosed(db, user.id, id, closed);
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice(`/debts/${id}`, closed ? "closed" : "reopened"));
}

export async function deleteDebtAction(id: string): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await deleteDebt(db, user.id, id);
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice("/debts", "deleted"));
}

export async function addChargeAction(
  debtId: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await addDebtCharge(
      db,
      user.id,
      debtId,
      validate(
        debtAdjustmentInput,
        fields(form, "amount", "occurredOn", "note", "clientRef"),
      ),
    );
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice(`/debts/${debtId}`, "charge"));
}

export async function deleteChargeAction(id: string): Promise<FormState> {
  const user = await userOrRedirect();
  let debtId: string;
  try {
    ({ debtId } = await deleteDebtCharge(db, user.id, id));
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice(`/debts/${debtId}`, "deleted"));
}
