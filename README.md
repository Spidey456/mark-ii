# Mark II

Plataforma de finanzas personales para cualquier persona: cada usuario empieza en blanco y
configura sus cuentas, categorías, metas, deudas y presupuestos a su manera.

Segunda versión de _Mis finanzas_. Nombre en clave; el nombre visible vive en `src/lib/brand.ts`.

- **Arquitectura y decisiones:** [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md)
- **Configurar Supabase y Google:** [`docs/CONFIGURAR-SUPABASE.md`](docs/CONFIGURAR-SUPABASE.md)

## Comandos

| Comando                  | Qué hace                                                                 |
| ------------------------ | ------------------------------------------------------------------------ |
| `npm run dev`            | Servidor de desarrollo (http://localhost:3000)                           |
| `npm run check`          | Lint (incluye fronteras entre capas), tipos, tests y formato             |
| `npm run build`          | Build de producción (no necesita secretos)                               |
| `npm run db:migrate`     | Aplica las migraciones pendientes                                        |
| `npm run test:isolation` | Suite de aislamiento entre usuarios y reglas de la base (no deja rastro) |

Vista previa del diseño sin sesión (solo desarrollo):
`/dev/preview?screen=home|home-empty|welcome-1|welcome-2|welcome-3|settings`.

## Estructura

```
src/
├── domain/       Reglas puras: dinero (Decimal), fechas por zona horaria, libro contable
├── lib/          Validación (Zod), formato, sugerencias de la bienvenida, marca
├── server/       Solo servidor: auth, base (Prisma), servicios por usuario, reloj
├── components/   Interfaz: piezas de diseño, formularios, pantallas (solo presentación)
└── app/          Rutas: (auth), welcome, (app), auth/confirm|callback, dev/preview
```

## Fases

- [ ] **1. Fundación** — estructura, esquema núcleo, aislamiento, auth (correo + Google),
      bienvenida, panel inicial, deploy _(código listo y probado en local; falta Supabase)_
- [ ] **2. Finanzas núcleo** — cuentas, categorías, ingresos/gastos, transferencias, recurrentes, historial
- [ ] **3. Planificación** — deudas, metas de ahorro, presupuestos
- [ ] **4. Panel y análisis** — KPIs, gráficos, navegación por períodos, reportes
- [ ] **5. Refinamiento** — errores, accesibilidad, seguridad, rendimiento, E2E, SMTP
