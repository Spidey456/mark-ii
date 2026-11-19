@AGENTS.md

# Mark II — convenciones del proyecto

Lee `docs/ARQUITECTURA.md` antes de cambios grandes.

- Interfaz e identificadores en inglés; comentarios y documentación en español.
- Multiusuario: el `userId` sale SOLO de `requireUser()`/`currentUser()`. Toda consulta filtra
  por `userId`; leer o borrar algo ajeno responde 404. Nunca aceptar `userId` del navegador.
- Sin datos predefinidos: nada se crea en la base sin una acción del usuario.
- Dinero: `Decimal` en código, `NUMERIC(14,2)` en la base, texto con 2 decimales en JSON.
- Fechas como texto ISO; "hoy" depende de la zona horaria del usuario; el reloj solo se lee en
  `src/server/clock.ts` (ESLint lo exige).
- Capas: `domain/` puro; `components/` no importa `server/` ni `app/` (acciones por props).
- Páginas: la función exportada solo pone `<Suspense>`; adentro, un contenedor async.
- Formularios: campos controlados (React 19 vacía los no controlados tras una acción).
- Antes de hacer commit, `npm run check` debe pasar.
