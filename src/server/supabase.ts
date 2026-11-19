// Cliente de Supabase para el servidor, con la sesión en cookies (patrón de Mark I).
import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseConfig } from "./config";

/** null si Supabase no está configurado (la app falla cerrada: nadie entra). */
export async function createSupabaseServerClient() {
  const config = supabaseConfig();
  if (!config) return null;

  const store = await cookies();
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        try {
          for (const { name, value, options } of list) {
            store.set(name, value, options);
          }
        } catch {
          // Un Server Component no puede escribir cookies; el proxy ya renovó la sesión.
        }
      },
    },
  });
}
