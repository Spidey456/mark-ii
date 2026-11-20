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
`/dev/preview?screen=home|home-empty|reports|add|welcome-1|welcome-2|welcome-3|settings`.

## Estructura

```
src/
├── domain/       Reglas puras: dinero (Decimal), fechas por zona horaria, libro contable
├── lib/          Validación (Zod), formato, sugerencias de la bienvenida, marca
├── server/       Solo servidor: auth, base (Prisma), servicios por usuario, reloj
├── components/   Interfaz: piezas de diseño, formularios, pantallas (solo presentación)
└── app/          Rutas: (auth), welcome, (app), auth/confirm|callback, dev/preview
```

## Producción

La app vive en **Vercel** (región `cle1`, Cleveland, fijada en `vercel.json`), junto a la base
en **Supabase** (`us-east-2`, Ohio). El código está en un repositorio **privado** de GitHub.

```
git push ──► GitHub ──► Vercel construye y publica (≈2 min) ──► https://…vercel.app
```

- **Cada `git push` a `main` publica una versión nueva.** Antes de subir: `npm run check`.
- **Variables en Vercel:** `DATABASE_URL` (transaction pooler, 6543), `SUPABASE_URL` y
  `SUPABASE_PUBLISHABLE_KEY`. `DIRECT_URL` solo se usa en tu computadora. `SITE_URL` solo
  hace falta con un dominio propio.
- **El build no necesita secretos:** `db.ts` abre la conexión en la primera consulta.
- **Las migraciones nuevas** se aplican desde tu computadora con `npm run db:migrate`, ANTES
  de subir el código que las usa.
- **Supabase gratuito pausa el proyecto tras 7 días sin uso.** Se reactiva desde su panel y
  los datos no se pierden.

## Fases

- [x] **1. Fundación** — estructura, esquema núcleo, aislamiento, auth (correo + Google),
      bienvenida, deploy _(falta solo activar Google en Supabase)_
- [x] **2. Finanzas núcleo** — ingresos, gastos y transferencias (crear, editar, borrar),
      historial con filtros y búsqueda, cuentas (editar, archivar), categorías, recurrentes
- [x] **3. Planificación** — deudas (pagos, cargos, evolución), metas (aportes y retiros),
      presupuestos (mensual con versiones o por período, total y por categoría)
- [x] **4. Panel y análisis** — KPIs, gráficos, navegación por mes/año/rango, comparación con
      el período anterior, reportes, patrimonio neto
- [x] **6. Interfaz amigable** — tema claro/oscuro/automático (sin destello al cargar), saludo según la
      hora, resumen en lenguaje simple, guía de primeros pasos, explicaciones de términos,
      atajos de fecha, tipos con color, transiciones suaves
- [ ] **5. Refinamiento** — errores, accesibilidad, seguridad, rendimiento, E2E, SMTP

## Dónde está cada cosa

| Pantalla    | Ruta                           | Qué hace                                                                                    |
| ----------- | ------------------------------ | ------------------------------------------------------------------------------------------- |
| Inicio      | `/`                            | Saldo de hoy, ingresos/gastos del período, presupuesto, metas, deudas, próximos recurrentes |
| Registrar   | `/add`                         | Gasto, ingreso, transferencia o pago de deuda                                               |
| Actividad   | `/activity`                    | Historial por período con filtros (tipo, cuenta, categoría) y búsqueda                      |
| Recurrentes | `/recurring`                   | Lo que se repite; registrar o saltar cada ocurrencia con un toque                           |
| Plan        | `/budgets`, `/goals`, `/debts` | Presupuestos, metas de ahorro y deudas                                                      |
| Reportes    | `/reports`                     | Año, mes o rango: comparación, mes a mes, categorías, ahorro, deuda                         |
| Ajustes     | `/settings`                    | Perfil, cuentas, categorías, recurrentes, cerrar sesión                                     |
