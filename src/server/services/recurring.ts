// Recurrentes: ingresos y gastos que se repiten. NO se registran solos (la spec deja la
// automatización para el futuro): la app avisa cuándo toca y el usuario confirma con un toque.

import { Decimal } from "@/domain/money";
import { dueStatus, nextOccurrence, type DueStatus } from "@/domain/recurring";
import type { CategoryKind, Frequency, IsoDate } from "@/domain/types";
import type { RecordOccurrenceInput, RecurringInput } from "@/lib/validation";
import { atomically, isUniqueViolation, lockRow } from "../atomic";
import { isoDateFromDb, isoDateToDb, money } from "../dto";
import { ensureId, NotFoundError, ValidationError } from "../errors";
import type { Db } from "../prisma";

export interface RecurringDTO {
  id: string;
  kind: CategoryKind;
  description: string;
  amount: string;
  account: { id: string; name: string };
  category: { id: string; name: string; icon: string | null } | null;
  frequency: Frequency;
  startOn: string;
  nextDueOn: string;
  status: DueStatus;
  paused: boolean;
}

const INCLUDE = {
  account: { select: { id: true, name: true } },
  category: { select: { id: true, name: true, icon: true } },
} as const;

type Row = Awaited<ReturnType<typeof findTemplates>>[number];

function findTemplates(db: Db, userId: string, id?: string) {
  return db.recurringTemplate.findMany({
    where: { userId, ...(id ? { id } : {}) },
    include: INCLUDE,
    orderBy: [{ nextDueOn: "asc" }, { description: "asc" }],
  });
}

function toDTO(r: Row, today: IsoDate): RecurringDTO {
  const nextDueOn = isoDateFromDb(r.nextDueOn);
  return {
    id: r.id,
    kind: r.kind,
    description: r.description,
    amount: money(new Decimal(r.amount.toString())),
    account: r.account,
    category: r.category,
    frequency: r.frequency,
    startOn: isoDateFromDb(r.startOn),
    nextDueOn,
    status: dueStatus(nextDueOn, today),
    paused: r.pausedAt !== null,
  };
}

export async function listRecurring(
  db: Db,
  userId: string,
  today: IsoDate,
): Promise<RecurringDTO[]> {
  return (await findTemplates(db, userId)).map((r) => toDTO(r, today));
}

export async function getRecurring(
  db: Db,
  userId: string,
  id: string,
  today: IsoDate,
): Promise<RecurringDTO> {
  ensureId(id, "Recurring item");
  const [row] = await findTemplates(db, userId, id);
  if (!row) throw new NotFoundError("Recurring item");
  return toDTO(row, today);
}

/** Lo que toca registrar: vencido, hoy o en los próximos 7 días (activos). */
export function dueSoon(items: RecurringDTO[]): RecurringDTO[] {
  return items.filter((r) => !r.paused && r.status !== "later");
}

const invalid = (field: string, message: string) =>
  new ValidationError(message, [{ field, message }]);

async function checkReferences(
  db: Db,
  userId: string,
  input: { kind: CategoryKind; accountId: string; categoryId: string | null },
  keep?: { accountId: string; categoryId: string | null },
) {
  const account = await db.account.findFirst({
    where: { id: input.accountId, userId },
  });
  if (!account) throw invalid("accountId", "Choose one of your accounts");
  if (account.archivedAt && keep?.accountId !== input.accountId) {
    throw invalid("accountId", "That account is archived");
  }
  if (input.categoryId) {
    const category = await db.category.findFirst({
      where: { id: input.categoryId, userId },
    });
    if (!category) throw invalid("categoryId", "Choose one of your categories");
    if (category.kind !== input.kind) {
      throw invalid(
        "categoryId",
        input.kind === "income"
          ? "Pick an income category"
          : "Pick an expense category",
      );
    }
  }
}

export async function createRecurring(
  db: Db,
  userId: string,
  input: RecurringInput,
): Promise<{ id: string }> {
  await checkReferences(db, userId, input);
  return db.recurringTemplate.create({
    data: {
      userId,
      kind: input.kind,
      description: input.description,
      amount: input.amount.toFixed(2),
      accountId: input.accountId,
      categoryUserId: input.categoryId ? userId : null,
      categoryId: input.categoryId,
      frequency: input.frequency,
      startOn: isoDateToDb(input.startOn),
      nextDueOn: isoDateToDb(input.startOn),
    },
    select: { id: true },
  });
}

/**
 * Editar. Si cambia el calendario (inicio o frecuencia), la próxima fecha se recalcula
 * después de la última ocurrencia ya registrada, para no pedir dos veces la misma.
 */
export async function updateRecurring(
  db: Db,
  userId: string,
  id: string,
  input: RecurringInput,
): Promise<void> {
  ensureId(id, "Recurring item");
  await atomically(db, async (tx) => {
    const existing = await tx.recurringTemplate.findFirst({
      where: { id, userId },
    });
    if (!existing) throw new NotFoundError("Recurring item");
    await checkReferences(tx, userId, input, existing);

    let nextDueOn = isoDateFromDb(existing.nextDueOn);
    const scheduleChanged =
      existing.frequency !== input.frequency ||
      isoDateFromDb(existing.startOn) !== input.startOn;
    if (scheduleChanged) {
      const last = await tx.transaction.aggregate({
        where: { userId, recurringId: id },
        _max: { occurrenceOn: true },
      });
      const lastOn = last._max.occurrenceOn;
      nextDueOn = lastOn
        ? nextOccurrence(input.startOn, input.frequency, isoDateFromDb(lastOn))
        : input.startOn;
    }

    await tx.recurringTemplate.updateMany({
      where: { id, userId },
      data: {
        kind: input.kind,
        description: input.description,
        amount: input.amount.toFixed(2),
        accountId: input.accountId,
        categoryUserId: input.categoryId ? userId : null,
        categoryId: input.categoryId,
        frequency: input.frequency,
        startOn: isoDateToDb(input.startOn),
        nextDueOn: isoDateToDb(nextDueOn),
      },
    });
  });
}

export async function setRecurringPaused(
  db: Db,
  userId: string,
  id: string,
  paused: boolean,
): Promise<void> {
  ensureId(id, "Recurring item");
  const count = paused
    ? await db.$executeRaw`UPDATE "recurring_templates" SET "paused_at" = now(), "updated_at" = now()
        WHERE "id" = ${id}::uuid AND "user_id" = ${userId}::uuid`
    : (
        await db.recurringTemplate.updateMany({
          where: { id, userId },
          data: { pausedAt: null },
        })
      ).count;
  if (count === 0) throw new NotFoundError("Recurring item");
}

/** Borra la plantilla. Lo ya registrado se queda en el historial. */
export async function deleteRecurring(
  db: Db,
  userId: string,
  id: string,
): Promise<void> {
  ensureId(id, "Recurring item");
  const { count } = await db.recurringTemplate.deleteMany({
    where: { id, userId },
  });
  if (count === 0) throw new NotFoundError("Recurring item");
}

/** Bloquea la plantilla y confirma que la ocurrencia que el usuario vio sigue pendiente. */
async function lockPending(
  tx: Db,
  userId: string,
  id: string,
  occurrenceOn: IsoDate,
) {
  if (!(await lockRow(tx, "recurring_templates", userId, id))) {
    throw new NotFoundError("Recurring item");
  }
  const template = await tx.recurringTemplate.findFirst({
    where: { id, userId },
  });
  if (!template) throw new NotFoundError("Recurring item");
  if (isoDateFromDb(template.nextDueOn) !== occurrenceOn) {
    throw new ValidationError("This one was already recorded or skipped.");
  }
  return template;
}

/** Registra la ocurrencia pendiente como un movimiento real y avanza a la siguiente. */
export async function recordOccurrence(
  db: Db,
  userId: string,
  id: string,
  input: RecordOccurrenceInput,
): Promise<{ transactionId: string }> {
  ensureId(id, "Recurring item");
  try {
    return await atomically(db, async (tx) => {
      const t = await lockPending(tx, userId, id, input.occurrenceOn);
      if (t.pausedAt) throw new ValidationError("This item is paused.");
      const categoryId = t.categoryId;
      await checkReferences(
        tx,
        userId,
        { kind: t.kind, accountId: input.accountId, categoryId },
        { accountId: t.accountId, categoryId },
      );
      const created = await tx.transaction.create({
        data: {
          userId,
          kind: t.kind,
          amount: input.amount.toFixed(2),
          occurredOn: isoDateToDb(input.occurredOn),
          accountId: input.accountId,
          categoryUserId: categoryId ? userId : null,
          categoryId,
          description: t.description,
          recurringUserId: userId,
          recurringId: id,
          occurrenceOn: isoDateToDb(input.occurrenceOn),
          clientRef: input.clientRef,
        },
        select: { id: true },
      });
      await tx.recurringTemplate.updateMany({
        where: { id, userId },
        data: {
          nextDueOn: isoDateToDb(
            nextOccurrence(
              isoDateFromDb(t.startOn),
              t.frequency,
              input.occurrenceOn,
            ),
          ),
        },
      });
      return { transactionId: created.id };
    });
  } catch (error) {
    // UNIQUE(recurring_id, occurrence_on) o el clientRef: ya estaba registrada.
    if (isUniqueViolation(error)) {
      throw new ValidationError("This one was already recorded.");
    }
    throw error;
  }
}

/** Salta la ocurrencia pendiente (no se registra nada) y avanza a la siguiente. */
export async function skipOccurrence(
  db: Db,
  userId: string,
  id: string,
  occurrenceOn: IsoDate,
): Promise<void> {
  ensureId(id, "Recurring item");
  await atomically(db, async (tx) => {
    const t = await lockPending(tx, userId, id, occurrenceOn);
    await tx.recurringTemplate.updateMany({
      where: { id, userId },
      data: {
        nextDueOn: isoDateToDb(
          nextOccurrence(isoDateFromDb(t.startOn), t.frequency, occurrenceOn),
        ),
      },
    });
  });
}
