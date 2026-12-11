// Marco de las pantallas de acceso. En la computadora, una hoja de cristal: a la izquierda la
// marca sobre el paisaje, a la derecha el formulario. En el celular, la marca va arriba.

import { Logo } from "@/components/ui";
import { APP_TAGLINE } from "@/lib/brand";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col items-center justify-center px-4 py-10 lg:p-8">
      <div className="glass-panel flex w-full max-w-sm flex-col gap-8 lg:grid lg:min-h-[38rem] lg:max-w-4xl lg:grid-cols-[1fr_1.15fr] lg:gap-0 lg:rounded-[2rem]">
        <div className="flex flex-col items-center gap-3 text-center lg:items-start lg:justify-between lg:p-10 lg:text-left">
          <Logo />
          <p className="text-sm text-ink-2 lg:max-w-[14ch] lg:text-3xl lg:leading-tight lg:font-semibold lg:tracking-tight lg:text-balance lg:text-ink">
            {APP_TAGLINE}
          </p>
        </div>
        <div className="flex flex-col lg:p-4">
          <div className="glass flex flex-1 flex-col justify-center rounded-card p-6 sm:p-8">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
