// Procesa un enlace de correo (confirmación de registro o recuperación de contraseña) y
// redirige. Lo usan las rutas /auth/confirm y /auth/recover.
import "server-only";

import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import {
  destinationFor,
  type LinkKind,
  type LinkOutcome,
} from "./email-link-routing";
import { createSupabaseServerClient } from "./supabase";

const TOKEN_TYPES: EmailOtpType[] = [
  "email",
  "signup",
  "recovery",
  "email_change",
];

export async function handleEmailLink(request: NextRequest, kind: LinkKind) {
  const params = request.nextUrl.searchParams;
  const outcome = await resolve(params, kind);
  return NextResponse.redirect(
    new URL(destinationFor(kind, outcome), request.url),
  );
}

async function resolve(
  params: URLSearchParams,
  kind: LinkKind,
): Promise<LinkOutcome> {
  const supabase = await createSupabaseServerClient();
  // Supabase avisa errores (por ejemplo, enlace vencido) con ?error=…&error_code=…
  if (!supabase || params.has("error")) return { ok: false, reason: "invalid" };

  // 1. Plantillas propias: ?token_hash=…&type=…  (cualquier dispositivo)
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;
  if (tokenHash && type && TOKEN_TYPES.includes(type)) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    return error
      ? { ok: false, reason: "invalid" }
      : {
          ok: true,
          recovery: type === "recovery",
          emailChange: type === "email_change",
        };
  }

  // 2. Plantillas por defecto: ?code=…  (flujo PKCE, mismo navegador)
  const code = params.get("code");
  if (code) {
    const flowId = params.get("sb_flow_id") ?? undefined;
    const { data, error } = await supabase.auth.exchangeCodeForSession(
      code,
      flowId ? { flowId } : undefined,
    );
    if (!error) {
      // La ruta dice si era recuperación (/auth/recover). Respaldo: la librería devuelve
      // `redirectType: "recovery"` al ejecutarse, aunque sus tipos no lo declaran.
      const redirectType = (data as { redirectType?: unknown }).redirectType;
      return {
        ok: true,
        recovery: kind === "recovery" || redirectType === "recovery",
      };
    }
    if (error.code === "pkce_code_verifier_not_found") {
      return { ok: false, reason: "other-browser" };
    }
    return { ok: false, reason: "invalid" };
  }

  return { ok: false, reason: "invalid" };
}
