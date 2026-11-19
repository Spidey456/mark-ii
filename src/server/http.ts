// Envoltorio de todos los endpoints de la API (patrón de Mark I): sesión → JSON → servicio →
// respuesta. Escrito una vez para que ningún endpoint olvide verificar la sesión.
import "server-only";

import { unstable_rethrow } from "next/navigation";
import type { NextRequest } from "next/server";
import type { z } from "zod";
import { requireUser, type User } from "./auth";
import { ValidationError } from "./errors";
import { errorResponse, NO_STORE, validate } from "./responses";

interface Context<P> {
  user: User;
  request: NextRequest;
  params: P;
}

const WITH_BODY = new Set(["POST", "PUT", "PATCH"]);

export function endpoint<P = Record<string, never>>(
  handler: (ctx: Context<P>) => Promise<unknown>,
  { status = 200 }: { status?: number } = {},
) {
  return async (request: NextRequest, context: { params: Promise<P> }) => {
    try {
      const user = await requireUser();
      // Exigir JSON también protege contra CSRF: un formulario de otro sitio no puede mandarlo.
      if (
        WITH_BODY.has(request.method) &&
        !request.headers.get("content-type")?.includes("application/json")
      ) {
        return Response.json(
          { error: "Body must be JSON (Content-Type: application/json)" },
          { status: 415, headers: NO_STORE },
        );
      }
      const result = await handler({
        user,
        request,
        params: await context.params,
      });
      if (result === undefined) {
        return new Response(null, { status: 204, headers: NO_STORE });
      }
      return Response.json(result, { status, headers: NO_STORE });
    } catch (error) {
      unstable_rethrow(error); // las señales internas de Next no son errores
      return errorResponse(error);
    }
  };
}

export function readQuery<T extends z.ZodType>(
  schema: T,
  request: NextRequest,
): z.output<T> {
  return validate(schema, Object.fromEntries(request.nextUrl.searchParams));
}

export async function readBody<T extends z.ZodType>(
  schema: T,
  request: NextRequest,
): Promise<z.output<T>> {
  let data: unknown;
  try {
    data = await request.json();
  } catch {
    throw new ValidationError("The body is not valid JSON");
  }
  return validate(schema, data);
}
