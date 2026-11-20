// GET /auth/confirm — adonde llevan los correos de CONFIRMACIÓN DE REGISTRO.
// Acepta las dos formas de enlace (?code= de las plantillas por defecto de Supabase y
// ?token_hash= de plantillas propias). La lógica está en src/server/email-links.ts.

import type { NextRequest } from "next/server";
import { handleEmailLink } from "@/server/email-links";

export function GET(request: NextRequest) {
  return handleEmailLink(request, "signup");
}
