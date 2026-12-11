// Marco de las pantallas con sesión: la hoja de cristal con la barra lateral (computadora) o
// las barras de arriba y abajo (celular). Lo usan el layout de la app y la vista previa.

import type { ReactNode } from "react";

export function AppShell({
  sidebar,
  header,
  bottomNav,
  children,
}: {
  sidebar: ReactNode;
  header: ReactNode;
  bottomNav: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col lg:p-8 xl:px-10">
      <div className="glass-panel mx-auto flex w-full flex-1 flex-col lg:grid lg:max-w-[85rem] lg:grid-cols-[14.5rem_minmax(0,1fr)] lg:rounded-[2rem]">
        {sidebar}
        <div className="flex min-w-0 flex-1 flex-col">
          {header}
          <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 pt-6 pb-28 sm:px-6 lg:max-w-6xl lg:p-8">
            {children}
          </main>
        </div>
      </div>
      {bottomNav}
    </div>
  );
}
