// Ayudantes de las Server Actions: sesión, lectura de campos y traducción de errores.
// (Un archivo "use server" solo puede exportar acciones; estas piezas viven aquí.)
import "server-only";

import { redirect } from "next/navigation";
import type { FormState } from "@/lib/forms";
import { currentUser } from "./auth";
import { db } from "./db";
import { NotFoundError, ValidationError } from "./errors";
import { getProfile, type ProfileDTO } from "./services/profile";

/** El usuario de la acción; sin sesión, a iniciar sesión (nunca se confía en el navegador). */
export async function userOrRedirect() {
  const user = await currentUser();
  if (!user) redirect("/sign-in");
  return user;
}

/** Usuario + perfil (la moneda y la zona horaria hacen falta en casi todas las acciones). */
export async function userWithProfile(): Promise<{
  userId: string;
  profile: ProfileDTO;
}> {
  const user = await userOrRedirect();
  const profile = await getProfile(db, user.id);
  if (!profile) redirect("/welcome");
  return { userId: user.id, profile };
}

/** Un campo de texto del formulario (o undefined). */
export function field(form: FormData, name: string): string | undefined {
  const v = form.get(name);
  return typeof v === "string" ? v : undefined;
}

/** Varios campos de una vez: fields(form, "amount", "occurredOn") → { amount, occurredOn }. */
export function fields<K extends string>(
  form: FormData,
  ...names: K[]
): Record<K, string | undefined> {
  return Object.fromEntries(names.map((n) => [n, field(form, n)])) as Record<
    K,
    string | undefined
  >;
}

/** Un campo con JSON (listas armadas en el navegador). Si no se puede leer, error claro. */
export function jsonField(form: FormData, name: string): unknown {
  try {
    return JSON.parse(field(form, name) ?? "null");
  } catch {
    throw new ValidationError("We couldn't read the form. Please try again.");
  }
}

/** Errores conocidos → mensajes para el formulario. Lo desconocido se registra y se oculta. */
export function toFormState(error: unknown): FormState {
  if (error instanceof ValidationError) {
    return {
      error: error.fields.length ? null : error.message,
      fields: Object.fromEntries(error.fields.map((f) => [f.field, f.message])),
    };
  }
  if (error instanceof NotFoundError) {
    return { error: "That item no longer exists.", fields: {} };
  }
  console.error(error);
  return { error: "Something went wrong. Please try again.", fields: {} };
}

/**
 * ¿Es seguro volver aquí después de guardar? Solo rutas internas ("/activity?m=2026-11").
 * Sin esto, un enlace con ?back=https://sitio-falso.com redirigiría fuera de la app
 * ("open redirect"). Igual que en Mark I.
 */
export function safeReturn(path: string | undefined, fallback = "/"): string {
  if (
    !path ||
    !path.startsWith("/") ||
    path.startsWith("//") ||
    path.includes("\\")
  ) {
    return fallback;
  }
  return path;
}

/** Agrega ?saved=… a una ruta: la pantalla de destino muestra el aviso "Saved". */
export function withNotice(path: string, notice: string): string {
  const url = new URL(path, "http://x");
  url.searchParams.set("saved", notice);
  return `${url.pathname}${url.search}`;
}
