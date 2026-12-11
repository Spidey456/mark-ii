"use client";
// Selector de tema de Ajustes. El servidor no sabe qué tema eligió el usuario (vive en el
// navegador): al hidratar se muestra "Auto" y luego la preferencia guardada.

import { useSyncExternalStore } from "react";
import {
  readPreference,
  setPreference,
  subscribeTheme,
  type ThemePreference,
} from "@/lib/theme";
import { Segmented } from "./fields";
import { IconMonitor, IconMoon, IconSun } from "./icons";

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
