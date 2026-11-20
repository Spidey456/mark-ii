// Enlaces que conservan la vista: el período y los filtros viven en la URL (igual que Mark I).
// Así recargar, compartir o tocar "atrás" en el celular mantiene lo que estabas mirando.

import { periodParams, type Period } from "@/domain/period";

/** Ruta + parámetros, sin los vacíos: href("/activity", { kind: "expense", q: "" }). */
export function href(
  path: string,
  params: Record<string, string | undefined | null> = {},
): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) query.set(key, value);
  }
  const text = query.toString();
  return text ? `${path}?${text}` : path;
}

/** La misma ruta mirando otro período (conservando los filtros de `extra`). */
export function periodHref(
  path: string,
  period: Period,
  extra: Record<string, string | undefined | null> = {},
): string {
  return href(path, { ...periodParams(period), ...extra });
}

type Params = Record<string, string | string[] | undefined>;

/** Un parámetro que debería ser único (?kind=expense). */
export function single(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Los parámetros de búsqueda como texto plano (para reenviarlos en enlaces). */
export function flatParams(params: Params): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    const v = single(value);
    if (v) out[key] = v;
  }
  return out;
}
