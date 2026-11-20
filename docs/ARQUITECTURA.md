# Mark II — Análisis y arquitectura

> Nombre en clave. Interfaz y código en inglés; comentarios y documentación en español
> (son para entender el proyecto mientras se construye).

## 1. Qué cambia respecto a Mark I

|                 | Mark I (`mis-finanzas`)                  | Mark II                                                   |
| --------------- | ---------------------------------------- | --------------------------------------------------------- |
| Usuarios        | 1 (correo en lista blanca)               | Cualquiera puede registrarse                              |
| Datos iniciales | Tu calendario Keiser, salario, metas     | **Ninguno.** Cada usuario empieza en blanco               |
| Dinero          | C$/US$ con tipo de cambio por movimiento | Una moneda por usuario (base preparada para varias)       |
| Cuentas         | No existen: un solo "disponible"         | Cuentas (efectivo, banco, billetera…) con saldo propio    |
| Categorías      | Lista fija en el código                  | Las crea cada usuario                                     |
| Pagos fijos     | Calendario fijo en la base               | Plantillas recurrentes que define el usuario              |
| Presupuestos    | No                                       | Mensuales (con historial) o por período                   |
| Login           | Correo + contraseña                      | Correo + contraseña + Google, con confirmación por correo |
| Idioma          | Español                                  | Inglés                                                    |

## 2. Qué se conserva de Mark I (y por qué)

Mark I resolvió bien problemas que Mark II vuelve a tener. Se portan los **patrones**, no los
archivos: varios de ellos contienen tus datos personales (fixtures, tests, ejemplos).

| Pieza de Mark I                                                                       | En Mark II                                                                         |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Capas `domain → server → app/components` con fronteras en ESLint                      | **Igual**                                                                          |
| Dominio puro: funciones sin base ni framework, con tests                              | **Igual**, reglas nuevas (cuentas, transferencias, presupuestos)                   |
| Dinero con `Decimal`, nunca `number`; `NUMERIC` en la base; texto en JSON             | **Igual**                                                                          |
| Fechas como texto ISO; "hoy" según zona horaria; el reloj solo en `reloj`             | **Igual**, pero la zona horaria es **del usuario**, no fija en Managua             |
| Prisma 7 + adaptador `pg`; cliente perezoso (el build no ve secretos)                 | **Igual**                                                                          |
| Supabase Auth con `getClaims()`, proxy que renueva sesión, capa de acceso única       | **Igual**, sin lista blanca + registro, confirmación, Google, recuperar contraseña |
| Servicios `(db, userId, entrada) → DTO`; validación Zod compartida API/formularios    | **Igual**                                                                          |
| `endpoint()` con sesión → JSON → servicio → errores HTTP; `unstable_rethrow`          | **Igual**                                                                          |
| CHECK en la base como última red; RLS activado sin políticas                          | **Igual**, más claves foráneas compuestas (ver §4)                                 |
| Contenedor/presentación; vista (período) en la URL; `<Suspense>` por Cache Components | **Igual**                                                                          |
| Server Actions con formularios controlados (React 19)                                 | **Igual**                                                                          |
| Pruebas de integración en transacciones que se deshacen                               | **Igual**, con dos usuarios sintéticos atacándose                                  |
| Encabezados de seguridad, `allowedDevOrigins`, Node 22.x, binario de rolldown         | **Igual**                                                                          |
| Fixture personal, categorías fijas, quincenas, NIO/USD, `ALLOWED_EMAIL`               | **Se elimina**                                                                     |

## 3. Modelo de datos

Todas las tablas tienen `user_id`. Los montos son `NUMERIC(14,2)` y siempre positivos: el
**tipo** del registro dice si el dinero entra o sale.

```
profiles            1 por usuario: nombre, moneda (ISO 4217), zona horaria, onboarding
accounts            dónde está el dinero: nombre, tipo, moneda, saldo inicial, archivada
categories          creadas por el usuario: tipo (income|expense), nombre, ícono, color
transactions        el libro contable: income | expense | transfer
recurring_templates (Fase 2) ingresos/gastos que se repiten; se registran con un toque
debts               (Fase 3) acreedor, monto original, saldo de partida, interés/plazos opcionales
debt_adjustments    (Fase 3) intereses o cargos que suben el saldo (opcional)
savings_goals       (Fase 3) meta, monto objetivo, fecha opcional, cuenta opcional
goal_contributions  (Fase 3) aportes (+) o retiros (−) a una meta
budgets             (Fase 3) mensual (con vigencia) o por período; límite total opcional
budget_lines        (Fase 3) límite por categoría
```

### Reglas que garantizan números correctos

- **Saldo de una cuenta** = saldo inicial + ingresos − gastos − transferencias que salen +
  transferencias que entran. **Nunca se guarda**: se calcula del libro contable, así no puede
  desincronizarse. (Para volúmenes grandes se calcula con `SUM()` en SQL, no en memoria.)
- **Una transferencia es un solo registro** con cuenta de origen y de destino. Por
  construcción no puede contarse como ingreso ni como gasto.
- **Pagar una deuda** es un gasto con `debt_id`: baja el saldo de la cuenta _y_ el de la deuda.
- **Ahorrar para una meta** es _apartar_ dinero (aportes), no moverlo: no cambia saldos de
  cuentas. Así se distingue "tengo C$10,000 en el banco" de "de eso, C$3,000 son para el viaje".
- **Doble envío**: cada formulario manda un identificador único (`client_ref`); la base tiene
  `UNIQUE(user_id, client_ref)`, así que un doble toque no crea dos registros.
- Las plantillas recurrentes generan ocurrencias; `UNIQUE(recurring_id, occurrence_on)` impide
  registrar dos veces la misma (reemplaza el candado de Mark I por una regla de la base).

### Lo que se muestra (y no se mezcla)

| Concepto                      | Qué es                                                             |
| ----------------------------- | ------------------------------------------------------------------ |
| Balance actual                | Suma de saldos de cuentas activas, hoy                             |
| Ingresos / gastos del período | Lo registrado entre las fechas elegidas (sin transferencias)       |
| Flujo de caja                 | Ingresos − gastos del período                                      |
| Ahorrado                      | Suma de aportes a metas (dinero apartado)                          |
| Deuda pendiente               | Suma de saldos de deudas abiertas                                  |
| Patrimonio neto               | Balance actual − deuda pendiente (solo si hay cuentas registradas) |

Cambiar de período **solo cambia lo que se mira**: nunca modifica registros.

## 4. Aislamiento entre usuarios (lo más importante de Mark II)

Cuatro capas, de afuera hacia adentro:

1. **Identidad solo desde la sesión verificada.** `requireUser()` valida la firma del token
   (`getClaims`). El `user_id` nunca viene del navegador (ni del cuerpo ni de la URL).
2. **Servicios con alcance de usuario.** Toda función recibe `userId` y toda consulta filtra
   por él. Leer o borrar algo ajeno responde 404, igual que si no existiera.
3. **Claves foráneas compuestas** `(user_id, account_id) → accounts(user_id, id)`. Aunque un
   bug olvidara una validación, la base **rechaza** una transacción de un usuario apuntando a
   la cuenta de otro.
4. **RLS activado sin políticas**: la API pública de Supabase no expone ninguna tabla.

Verificación: una suite de integración crea dos usuarios sintéticos y comprueba, servicio por
servicio, que B no puede ver, editar, borrar ni enlazar nada de A.

_Endurecimiento futuro (no ahora):_ ejecutar cada petición con un rol de PostgreSQL sin
privilegios y políticas RLS por usuario. Añade una quinta capa a costa de complejidad.

## 5. Autenticación

- **Registro** con correo + contraseña → correo de confirmación → `/auth/confirm` → bienvenida.
  Con las plantillas por defecto de Supabase el enlace trae `?code=` (PKCE): abre sesión solo en
  el navegador donde te registraste; en otro, el correo igual queda confirmado y basta iniciar
  sesión. Con plantillas propias (SMTP) se usa `token_hash`, que funciona en cualquier dispositivo.
- **Google** → `/auth/callback` (flujo PKCE) → bienvenida.
- **Recuperar contraseña** → correo → `/auth/recover` → `/reset-password` (mismo navegador con las
  plantillas por defecto).
- **Bienvenida (onboarding)**, ligera y saltable: nombre + moneda (zona horaria detectada
  sola) → primera cuenta (opcional) → categorías sugeridas que el usuario _elige_ (opcional).
  Nada se crea sin una acción del usuario.
- Antes de abrirla al público: SMTP propio (el de Supabase gratuito envía muy pocos correos
  por hora) y límites de intentos.

## 6. Diseño

Identidad nueva, joven y limpia (sección 12 de la especificación), sobre los fundamentos que
ya funcionaron: tokens de color con modo oscuro, paleta de gráficos validada para daltonismo,
cifra principal única por pantalla, pantallas pensadas primero para el celular, estados vacíos
cuidados. La guía de estilo se valida con capturas antes de construir las pantallas grandes.

## 7. Infraestructura

|             |                                                                                 |
| ----------- | ------------------------------------------------------------------------------- |
| Código      | Repositorio **privado nuevo** en GitHub (`mark-ii`), sin el historial de Mark I |
| Base y Auth | **Proyecto nuevo de Supabase** (el plan gratis permite 2; Mark I usa 1)         |
| Hosting     | **Proyecto nuevo en Vercel**, publicado desde el final de la Fase 1             |

Con un solo proyecto de Supabase para Mark II, desarrollo y producción comparten base al
principio; las pruebas no dejan rastro (transacciones que se deshacen, usuarios sintéticos).

## 8. Fases

| Fase                    | Entrega                                                                                                                                        | Cómo se verifica                                                                                       |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| **1. Fundación**        | Proyecto, capas, esquema núcleo (perfiles, cuentas, categorías, transacciones), auth completa, bienvenida, guía de estilo, panel vacío, deploy | Tests de dominio; migración en base local; aislamiento con 2 usuarios; registro/login reales; capturas |
| **2. Finanzas núcleo**  | Cuentas, categorías, ingresos/gastos (crear, editar, borrar), transferencias, recurrentes, historial con filtros y búsqueda, saldos            | Tests de saldos (incluida la prueba de que una transferencia no altera totales); integración           |
| **3. Planificación**    | Deudas con pagos y ajustes, metas con aportes, presupuestos                                                                                    | Tests de saldos de deuda, progreso y uso de presupuesto                                                |
| **4. Panel y análisis** | KPIs, gráficos, navegación por mes/año/rango, comparaciones, patrimonio                                                                        | Tests de cálculos por período; capturas claro/oscuro                                                   |
| **5. Refinamiento**     | Errores, accesibilidad, revisión de seguridad, rendimiento, pruebas E2E (Playwright), SMTP                                                     | E2E de punta a punta; auditoría                                                                        |

Cada fase termina funcionando, probada y publicada antes de empezar la siguiente.
