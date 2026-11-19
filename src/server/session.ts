// Renovación de la sesión dentro del proxy (patrón de Mark I).
// El token dura poco; cuando vence se cambia por uno nuevo y se escriben cookies nuevas.
// Las páginas no pueden escribir cookies; el proxy sí, porque corre ANTES de la página.

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseConfig } from "./config";

export async function refreshSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const config = supabaseConfig();
  if (!config) return { response, signedIn: false };

  const supabase = createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list, headers) {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) {
          response.cookies.set(name, value, options);
        }
        for (const [key, value] of Object.entries(headers)) {
          response.headers.set(key, value);
        }
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  return { response, signedIn: typeof data?.claims.sub === "string" };
}

/** Redirección que conserva las cookies renovadas. */
export function redirectKeepingCookies(
  request: NextRequest,
  path: string,
  base: NextResponse,
) {
  const redirect = NextResponse.redirect(new URL(path, request.url));
  for (const cookie of base.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}
