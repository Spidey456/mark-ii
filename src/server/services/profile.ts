// Perfil del usuario: nombre, moneda, zona horaria y estado de la bienvenida.
//
// Patrón de todos los servicios (igual que Mark I): (db, userId, entrada validada) → DTO.
// El userId SIEMPRE viene de la sesión verificada; nunca del navegador.

import type { ProfileInput } from "@/lib/validation";
import { ValidationError } from "../errors";
import type { Db } from "../prisma";

export interface ProfileDTO {
  displayName: string | null;
  currency: string;
  timezone: string;
  onboarded: boolean;
}

export async function getProfile(
  db: Db,
  userId: string,
): Promise<ProfileDTO | null> {
  const row = await db.profile.findUnique({ where: { userId } });
  return row
    ? {
        displayName: row.displayName,
        currency: row.currency,
        timezone: row.timezone,
        onboarded: row.onboardedAt !== null,
      }
    : null;
}

/**
 * Crea o actualiza el perfil. La moneda solo puede cambiarse mientras no haya cuentas:
 * con una sola moneda por usuario, cambiarla después re-etiquetaría montos ya registrados
 * (C$500 pasarían a "decir" US$500).
 */
export async function saveProfile(
  db: Db,
  userId: string,
  input: ProfileInput,
): Promise<ProfileDTO> {
  const existing = await db.profile.findUnique({ where: { userId } });
  if (existing && existing.currency !== input.currency) {
    const accounts = await db.account.count({ where: { userId } });
    if (accounts > 0) {
      throw new ValidationError(
        "Currency can't change once you have accounts",
        [
          {
            field: "currency",
            message:
              "Your accounts already use this currency. Multi-currency support is coming later.",
          },
        ],
      );
    }
  }
  const row = await db.profile.upsert({
    where: { userId },
    create: { userId, ...input },
    update: input,
  });
  return {
    displayName: row.displayName,
    currency: row.currency,
    timezone: row.timezone,
    onboarded: row.onboardedAt !== null,
  };
}

/** Marca la bienvenida como terminada (o saltada). La hora la pone la base: now(). */
export async function completeOnboarding(db: Db, userId: string) {
  await db.$executeRaw`
    UPDATE "profiles" SET "onboarded_at" = now(), "updated_at" = now()
    WHERE "user_id" = ${userId}::uuid AND "onboarded_at" IS NULL`;
}
