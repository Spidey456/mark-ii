// A diferencia de layout.tsx (que persiste), una plantilla se vuelve a montar en cada
// navegación: así cada pantalla entra con una animación suave (sube 6 px y aparece).
// Quien pidió menos movimiento en su sistema no la ve (globals.css).

export default function AppTemplate({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 animate-rise flex-col gap-6">{children}</div>
  );
}
