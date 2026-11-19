// Marco de las pantallas de acceso: centrado, con la marca arriba. En el celular ocupa la
// pantalla; en la computadora es una tarjeta flotante sobre el fondo.

import { Logo } from "@/components/ui";
import { APP_TAGLINE } from "@/lib/brand";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-sm flex-col gap-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <Logo />
          <p className="text-sm text-muted">{APP_TAGLINE}</p>
        </div>
        <div className="rounded-card border border-border bg-surface p-6 shadow-card sm:p-8">
          {children}
        </div>
      </div>
    </div>
  );
}
