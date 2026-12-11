# Prompt: rediseño glassmorphism de Mark II

Rediseña la interfaz completa de Mark II con la estructura y el glassmorphism de la imagen de
referencia. Mira primero la imagen:
`C:\Users\sarav\Desktop\WhatsApp Image 2026-12-09 at 3.35.02 PM.jpeg`

El objetivo es que se sienta como un panel de cristal flotando sobre un paisaje, sin perder
lectura ni rapidez: es una app de finanzas que se usa a diario, muchas veces desde el celular.

## Skills: invócalas con la herramienta Skill

1. `impeccable`: dirige el rediseño, en modo **Operate**. La dirección visual ya está decidida
   aquí (panel de cristal sobre paisaje): no propongas otras ni hagas la ronda de conceptos. Sus
   reglas contra el vidrio, las cifras grandes y los sparklines ceden ante este encargo.
2. `apple-design`: materiales, profundidad y legibilidad del cristal (sección 12 y 14).
3. `dataviz`: antes de tocar cualquier gráfico.
4. `emil-design-eng`: estados hover, foco, presionado y transiciones.
5. `mobile-native`: versión de celular.
6. `animation-performance`: costo del desenfoque y del movimiento.
7. Al final, para verificar: `playwright-cli` (capturas), `break-ui` (datos extremos) y
   `fix-layout-shift`.

No uses `design-taste-frontend` ni `scroll-craft`: son para landing pages.

## Qué tomar de la referencia

De la imagen interesa la interfaz. El jarrón, las flores, la taza y el título del póster son
decoración del anuncio; la marca "Lithe" y sus textos tampoco se copian.

- **Fondo con profundidad:** capas de olas o montañas abstractas (SVG/CSS) detrás de todo. Sin
  algo detrás, el cristal no se nota.
- **Un contenedor grande de cristal** (en computadora) con la barra lateral y el contenido.
- **Tarjetas internas:** translúcidas, borde fino más luminoso arriba, esquinas amplias y un tinte
  propio por indicador.
- **Jerarquía de materiales:** barra lateral más densa, tarjetas más ligeras.
- **Cuadrícula:** fila de 4 indicadores; gráfico ancho + lista; lista + tarjeta destacada.

## Colores: todavía no

No copies los colores de la imagen; la paleta llega después. Usa los tokens actuales de
`src/app/globals.css` y crea los que falten por rol (fondo, capas del paisaje, cristal, borde,
brillo, tinte de cada indicador). Ningún color suelto en los componentes: cambiar la paleta debe
ser editar solo ese archivo. Deben funcionar los temas claro y oscuro.

## Cómo aplicarlo

**Navegación.** Computadora: barra lateral con Home, Activity, Plan (Budgets, Goals, Debts),
Reports, Accounts, Categories, Recurring y Settings, más el botón Add. Celular: conserva la barra
inferior con el "+" al centro, en cristal.

**Dashboard** (`src/components/screens/home.tsx`), todo con datos que ya existen:

| Referencia            | Mark II                                                        |
| --------------------- | -------------------------------------------------------------- |
| Saludo                | Saludo y resumen actuales, con el selector de período          |
| 4 indicadores         | Available balance (el principal), Income, Expenses y Net       |
| Mini gráficos         | Solo Income, Expenses y Net, calculados de `trend`             |
| Sales Overview        | Ingresos y gastos por mes                                      |
| Top Products          | Spending by category                                           |
| Recent Orders         | Transacciones recientes                                        |
| "Business is growing" | Tarjeta destacada con presupuesto o meta; con paisaje de fondo |

Conserva lo que la referencia no tiene: cuentas, próximos pagos, deudas, patrimonio neto, primeros
pasos, accesos rápidos y estados vacíos. No agregues buscador, campana ni avatar: no hay función
detrás.

**Resto de la app.** El mismo sistema en todas las pantallas: Activity, Plan, Reports, Accounts,
Categories, Recurring, Settings, formularios, acceso y bienvenida. Empieza por las piezas de
`src/components/ui.tsx`, que casi todas comparten. En los formularios, cristal más opaco.

## Límites

- Solo presentación: no cambies servicios, base de datos, autenticación ni textos.
- Contraste mínimo de 4.5:1 en el texto, medido sobre la zona más desfavorable del fondo.
- `backdrop-filter` solo en pocas superficies grandes; nunca anidado ni en filas de listas. Las
  tarjetas internas logran el efecto con transparencia, borde y brillo.
- Respeta `prefers-reduced-transparency`, `prefers-contrast` y `prefers-reduced-motion`.
- Sin movimiento continuo en el fondo ni animaciones de entrada elaboradas.
- Sigue `CLAUDE.md` y `AGENTS.md`. No agregues dependencias sin preguntar.

## Orden y verificación

1. Tokens, fondo, piezas base, navegación y dashboard. **Detente y muéstrame capturas** en
   computadora (1440 px) y celular (390 px), en claro y oscuro.
2. Con mi visto bueno, el resto de las pantallas.
3. Verificación final con las skills del punto 7.

Para ver las pantallas sin sesión ni base de datos usa `/dev/preview?screen=home` (también
`home-empty`, `reports`, `add`, `welcome-1` a `3` y `settings`); agrega ahí las que falten y haz
que muestre la nueva barra lateral.

Terminado significa: todas las pantallas con el nuevo sistema, sin desbordes a 390 px, contraste
comprobado y `npm run check` aprobado. No hagas commit hasta que yo lo pida.
