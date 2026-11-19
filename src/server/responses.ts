// Validación y traducción de errores a respuestas HTTP. Sin cookies ni red: se puede probar.

import type { z } from "zod";
import { NotFoundError, UnauthenticatedError, ValidationError } from "./errors";

/** Las respuestas de la API dependen del usuario: nadie debe guardarlas en caché. */
export const NO_STORE = { "Cache-Control": "private, no-store" };

/** Valida con Zod; si falla, lanza ValidationError con el detalle por campo. */
export function validate<T extends z.ZodType>(
  schema: T,
  data: unknown,
): z.output<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ValidationError(
      "Please check the highlighted fields",
      result.error.issues.map((i) => ({
        field: i.path.join(".") || "(form)",
        message: i.message,
      })),
    );
  }
  return result.data;
}

function json(status: number, body: unknown) {
  return Response.json(body, { status, headers: NO_STORE });
}

/**
 * Cada error conocido tiene su código. Cualquier otro es un fallo nuestro (500): se registra
 * completo en el servidor, pero al cliente le llega un mensaje genérico, sin detalles internos.
 */
export function errorResponse(error: unknown): Response {
  if (error instanceof UnauthenticatedError)
    return json(401, { error: error.message });
  if (error instanceof NotFoundError)
    return json(404, { error: error.message });
  if (error instanceof ValidationError) {
    return json(400, { error: error.message, fields: error.fields });
  }
  console.error(error);
  return json(500, { error: "Something went wrong. Please try again." });
}
