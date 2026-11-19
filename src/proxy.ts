// Proxy: corre antes de cada petición (igual que Mark I).
//   1. Renueva la sesión si el token venció.
//   2. Redirige rápido: sin sesión → /sign-in; con sesión en una página de acceso → inicio.
// Es un chequeo "optimista": la verificación que cuenta está en cada página y endpoint
// (src/server/auth.ts). La API nunca redirige: responde 401 por su cuenta.

import type { NextRequest } from "next/server";
import { redirectKeepingCookies, refreshSession } from "@/server/session";

/** Páginas para gente SIN sesión (si ya entraste, te mandan al inicio). */
const GUEST_ONLY = ["/sign-in", "/sign-up", "/forgot-password"];
/** Rutas que cualquiera puede abrir (los enlaces de los correos, el regreso de Google). */
const PUBLIC_PREFIXES = ["/auth/", "/api/"];

export async function proxy(request: NextRequest) {
  const { response, signedIn } = await refreshSession(request);
  const path = request.nextUrl.pathname;

  if (PUBLIC_PREFIXES.some((p) => path.startsWith(p))) return response;
  // Vista previa con datos de EJEMPLO, solo en desarrollo (en producción da 404).
  if (process.env.NODE_ENV === "development" && path === "/dev/preview") {
    return response;
  }
  if (GUEST_ONLY.includes(path)) {
    return signedIn ? redirectKeepingCookies(request, "/", response) : response;
  }
  if (!signedIn) return redirectKeepingCookies(request, "/sign-in", response);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
