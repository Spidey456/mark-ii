// GET /auth/callback?code=… — adonde vuelve Google después de que eliges tu cuenta.
//
// Flujo PKCE: al salir hacia Google guardamos un secreto en una cookie; aquí Supabase cambia
// el código por una sesión SOLO si ese secreto coincide. Así un código robado no sirve en
// otro navegador.

import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/server/supabase";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const target = (path: string) =>
    NextResponse.redirect(new URL(path, request.url));

  const supabase = await createSupabaseServerClient();
  if (code && supabase) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return target("/"); // la página decide: panel o bienvenida
  }
  return target("/sign-in?error=google");
}
