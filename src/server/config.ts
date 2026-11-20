// Configuración leída de variables de entorno del SERVIDOR (sin NEXT_PUBLIC_: nunca llegan
// al navegador; todo el login ocurre en el servidor).

/** Solo "https://<proyecto>.supabase.co": el panel muestra URLs con ruta que romperían el login. */
export function projectOrigin(value: string | undefined): string | null {
  if (!value?.trim()) return null;
  try {
    return new URL(value.trim()).origin;
  } catch {
    return null;
  }
}

export function supabaseConfig(): { url: string; key: string } | null {
  const url = projectOrigin(process.env.SUPABASE_URL);
  const key = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();
  return url && key ? { url, key } : null;
}

/**
 * La dirección pública de la app. A ella apuntan los enlaces de los correos de Supabase y el
 * regreso de Google. Sale de la configuración, NUNCA del encabezado Host de la petición: un
 * atacante podría falsificar ese encabezado para que el enlace del correo apunte a su sitio.
 *
 * Orden: SITE_URL (para un dominio propio) → la dirección de producción que Vercel pone en
 * VERCEL_PROJECT_PRODUCTION_URL (la fija la plataforma, sin "https://") → localhost.
 */
export function siteUrl(): string {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  return (
    projectOrigin(process.env.SITE_URL) ??
    (vercel ? projectOrigin(`https://${vercel}`) : null) ??
    "http://localhost:3000"
  );
}
