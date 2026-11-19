// Errores con significado: los servicios los lanzan y la capa HTTP/acciones los traduce.
// Los servicios no saben nada de HTTP: los usan la API, las páginas y los scripts.

/** Algo que el usuario puede corregir → 400. */
export class ValidationError extends Error {
  constructor(
    message: string,
    public readonly fields: { field: string; message: string }[] = [],
  ) {
    super(message);
  }
}

/** No existe, o no es de este usuario (no se distingue a propósito) → 404. */
export class NotFoundError extends Error {
  constructor(what: string) {
    super(`${what} not found`);
  }
}

/** Sin sesión válida → 401. */
export class UnauthenticatedError extends Error {
  constructor() {
    super("Please sign in to continue");
  }
}
