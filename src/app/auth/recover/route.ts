// GET /auth/recover — adonde llevan los correos de RECUPERAR CONTRASEÑA.
// Una ruta propia (y no /auth/confirm) para saber, aun si el enlace falla, que era una
// recuperación y mostrar el mensaje correcto.

import type { NextRequest } from "next/server";
import { handleEmailLink } from "@/server/email-links";

export function GET(request: NextRequest) {
  return handleEmailLink(request, "recovery");
}
