"use server";
// Acciones de movimientos (ingresos, gastos, transferencias y pagos de deudas).

import { redirect, unstable_rethrow } from "next/navigation";
import type { FormState } from "@/lib/forms";
import { transactionInput } from "@/lib/validation";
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
  createTransaction,
  deleteTransaction,
  updateTransaction,
} from "@/server/services/transactions";

function read(form: FormData) {
  return validate(
    transactionInput,
    fields(
      form,
      "kind",
      "amount",
      "occurredOn",
      "accountId",
      "toAccountId",
      "categoryId",
      "debtId",
      "description",
      "note",
      "clientRef",
    ),
  );
}

export async function createTransactionAction(
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await userOrRedirect();
  let kind: string;
  try {
    const input = read(form);
    kind = input.debtId ? "payment" : input.kind;
    await createTransaction(db, user.id, input);
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(
    withNotice(safeReturn(fields(form, "back").back, "/activity"), kind),
  );
}

export async function updateTransactionAction(
  id: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await updateTransaction(db, user.id, id, read(form));
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(
    withNotice(safeReturn(fields(form, "back").back, "/activity"), "updated"),
  );
}

export async function deleteTransactionAction(
  id: string,
  back: string,
): Promise<FormState> {
  const user = await userOrRedirect();
  try {
    await deleteTransaction(db, user.id, id);
  } catch (error) {
    unstable_rethrow(error);
    return toFormState(error);
  }
  redirect(withNotice(safeReturn(back, "/activity"), "deleted"));
}
