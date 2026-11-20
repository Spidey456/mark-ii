// Guardianes de página: lo que toda pantalla con sesión verifica al empezar.
// Se llaman DENTRO de un <Suspense> (dependen de la petición; no se pueden pre-generar).
import "server-only";

import { randomUUID } from "node:crypto";
import { notFound, redirect } from "next/navigation";
import { monthOf } from "@/domain/dates";
import type { IsoDate, Month } from "@/domain/types";
import { currencySymbol } from "@/lib/format";
import { currentUser, type User } from "./auth";
import { today } from "./clock";
import { db } from "./db";
import { NotFoundError } from "./errors";
import { getProfile, type ProfileDTO } from "./services/profile";

/** Pantallas normales: sesión + bienvenida terminada. Si no, redirige a donde toca. */
export async function requireReadyUser(): Promise<{
  user: User;
  profile: ProfileDTO;
}> {
  const user = await currentUser();
  if (!user) redirect("/sign-in");
  const profile = await getProfile(db, user.id);
  if (!profile || !profile.onboarded) redirect("/welcome");
  return { user, profile };
}

/** Pasos de la bienvenida: solo sesión (el perfil puede no existir todavía). */
export async function requireWelcomeUser(): Promise<{
  user: User;
  profile: ProfileDTO | null;
}> {
  const user = await currentUser();
  if (!user) redirect("/sign-in");
  const profile = await getProfile(db, user.id);
  if (profile?.onboarded) redirect("/"); // ya terminó: no repetir la bienvenida
  return { user, profile };
}

export interface PageContext {
  userId: string;
  profile: ProfileDTO;
  currency: string;
  symbol: string;
  /** "Hoy" en la zona horaria del usuario. */
  today: IsoDate;
  month: Month;
  /** Identificador nuevo para el formulario de esta carga (evita dobles envíos). */
  clientRef: string;
}

/** Todo lo que casi cualquier pantalla necesita, en una llamada. */
export async function pageContext(): Promise<PageContext> {
  const { user, profile } = await requireReadyUser();
  const day = await today(profile.timezone);
  return {
    userId: user.id,
    profile,
    currency: profile.currency,
    symbol: currencySymbol(profile.currency),
    today: day,
    month: monthOf(day),
    clientRef: randomUUID(),
  };
}

/** "No existe o no es tuyo" → página 404 (nunca se distingue entre ambos). */
export async function orNotFound<T>(promise: Promise<T>): Promise<T> {
  try {
    return await promise;
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}
