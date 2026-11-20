"use client";
// Botones de tema. El servidor no sabe qué tema eligió el usuario (vive en el navegador), así
// que el ícono correcto se muestra con CSS (`dark:`), sin esperar a React: nunca parpadea.

import { useSyncExternalStore } from "react";
import {
  readPreference,
  resolvedTheme,
  setPreference,
  subscribeTheme,
  type ThemePreference,
} from "@/lib/theme";
import { Segmented } from "./fields";
import { IconMonitor, IconMoon, IconSun } from "./icons";

/** Sol/luna: alterna entre claro y oscuro con un toque. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  // En el servidor (y al hidratar) no se conoce: null → etiqueta genérica.
  const theme = useSyncExternalStore(subscribeTheme, resolvedTheme, () => null);
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => setPreference(next)}
      aria-label={theme ? `Switch to ${next} mode` : "Switch theme"}
      title={theme ? `Switch to ${next} mode` : "Switch theme"}
      className={`grid size-11 place-items-center rounded-full text-ink-2 transition hover:bg-surface-2 active:scale-95 ${className}`}
    >
      <IconMoon className="size-[21px] dark:hidden" />
      <IconSun className="hidden size-[22px] dark:block" />
    </button>
  );
}

/** Para Ajustes: claro, oscuro o como el sistema. */
export function AppearancePicker() {
  const preference = useSyncExternalStore<ThemePreference>(
    subscribeTheme,
    readPreference,
    () => "system",
  );
  return (
    <Segmented
      label="Appearance"
      value={preference}
      onChange={setPreference}
      options={[
        {
          value: "light",
          label: (
            <>
              <IconSun className="size-4" /> Light
            </>
          ),
        },
        {
          value: "dark",
          label: (
            <>
              <IconMoon className="size-4" /> Dark
            </>
          ),
        },
        {
          value: "system",
          label: (
            <>
              <IconMonitor className="size-4" /> Auto
            </>
          ),
        },
      ]}
    />
  );
}
