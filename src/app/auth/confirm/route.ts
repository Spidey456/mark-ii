// GET /auth/confirm?token_hash=…&type=… — adonde llevan los enlaces de los correos.
//
// Se usa token_hash (y no el flujo con código) porque funciona aunque abras el correo en OTRO
// dispositivo: te registras en la computadora y confirmas desde el celular. El correo de
// Supabase debe apuntar aquí (ver docs/CONFIGURAR-SUPABASE.md).

import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/server/supabase";

const NEXT_BY_TYPE: Record<string, string> = {
  recovery: "/reset-password", // olvidé mi contraseña
  signup: "/welcome", // confirmación de registro
  email: "/welcome",
  email_change: "/settings",
};

export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type") as EmailOtpType | null;
  const target = (path: string) =>
    NextResponse.redirect(new URL(path, request.url));

  const supabase = await createSupabaseServerClient();
  if (tokenHash && type && supabase && type in NEXT_BY_TYPE) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) return target(NEXT_BY_TYPE[type]);
  }
  return target("/sign-in?error=link");
}
