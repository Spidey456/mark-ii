// Guardianes de página: lo que toda pantalla con sesión verifica al empezar.
// Se llaman DENTRO de un <Suspense> (dependen de la petición; no se pueden pre-generar).
import "server-only";

import { redirect } from "next/navigation";
import { currentUser, type User } from "./auth";
import { db } from "./db";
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
