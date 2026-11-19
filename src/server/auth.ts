// Capa de acceso: ¿quién hace esta petición? Es el ÚNICO lugar que responde eso.
//
// En Mark II cualquier persona puede registrarse, así que ya no hay lista blanca de correos:
// basta una sesión con firma válida y el correo confirmado. Todo lo demás (qué datos ve cada
// quien) lo garantizan los servicios filtrando por `user.id`.
import "server-only";

import { connection } from "next/server";
import { cache } from "react";
import { UnauthenticatedError } from "./errors";
import { createSupabaseServerClient } from "./supabase";

export interface User {
  id: string;
  email: string;
}

/**
 * El usuario de esta petición, o null.
 * `getClaims()` VERIFICA la firma del token (una cookie se puede falsificar; la firma no).
 * `cache` evita repetir la verificación dentro de una misma página.
 */
export const currentUser = cache(async (): Promise<User | null> => {
  await connection(); // depende de la petición (y Supabase consulta el reloj)
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase.auth.getClaims();
  if (error || !data) return null;

  const { sub, email } = data.claims;
  if (typeof sub !== "string" || typeof email !== "string") return null;
  return { id: sub, email };
});

/** Como currentUser(), pero lanza UnauthenticatedError (→ 401) si no hay sesión. */
export async function requireUser(): Promise<User> {
  const user = await currentUser();
  if (!user) throw new UnauthenticatedError();
  return user;
}
