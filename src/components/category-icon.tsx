// Íconos de categorías y metas: dibujos de línea en vez de emojis, para que se vean igual en
// todos los equipos y tomen los colores de la app.
//
// En la base se sigue guardando el emoji (es solo la CLAVE del dibujo): así lo que ya estaba
// guardado cambia de aspecto sin migrar nada. Una clave sin dibujo se muestra como etiqueta.

import type { ReactNode } from "react";
import {
  IconHome,
  IconRepeat,
  IconSparkles,
  IconTag,
  IconTarget,
  Svg,
} from "./icons";

type Props = { className?: string };
interface Glyph {
  /** Nombre para lectores de pantalla. */
  label: string;
  Icon: (p: Props) => ReactNode;
}

/** Un dibujo a partir de sus trazos. */
const draw = (d: string, extra?: ReactNode) =>
  function Drawn(p: Props) {
    return (
      <Svg {...p}>
        <path d={d} />
        {extra}
      </Svg>
    );
  };

const GLYPHS: Record<string, Glyph> = {
  "🛒": {
    label: "Cart",
    Icon: draw(
      "M2.5 4H5l2.2 10.2a1.5 1.5 0 0 0 1.5 1.3h8.6a1.5 1.5 0 0 0 1.5-1.2L20.5 7.5H5.8M9 19.5h.01M17 19.5h.01",
    ),
  },
  "🍔": {
    label: "Cutlery",
    Icon: draw(
      "M5 3.5v5a2.75 2.75 0 0 0 5.5 0v-5M7.75 3.5v17M18.5 20.5v-17c-2.5 1-4 3.8-4 7.2 0 1.4.8 2.3 2 2.3h2",
    ),
  },
  "🏠": { label: "House", Icon: IconHome },
  "🚌": {
    label: "Bus",
    Icon: draw(
      "M4.5 12.5h15M12 4v8.5M7.5 15.5h.01M16.5 15.5h.01M7 18.5v1.75M17 18.5v1.75",
      <rect x="4.5" y="4" width="15" height="14.5" rx="2.5" />,
    ),
  },
  "💡": {
    label: "Light bulb",
    Icon: draw(
      "M9 17.5h6M10 20.5h4M9 17.5c0-2-.8-2.8-1.8-4a6 6 0 1 1 9.6 0c-1 1.2-1.8 2-1.8 4",
    ),
  },
  "📱": {
    label: "Phone",
    Icon: draw(
      "M11 18h2",
      <rect x="6.5" y="2.75" width="11" height="18.5" rx="2.5" />,
    ),
  },
  "🎬": {
    label: "Film",
    Icon: draw(
      "M8 4.5v15M16 4.5v15M3 9.5h5M3 14.5h5M16 9.5h5M16 14.5h5",
      <rect x="3" y="4.5" width="18" height="15" rx="2.5" />,
    ),
  },
  "🩺": {
    label: "Health",
    Icon: draw(
      "M12 20S3.5 15 3.5 9.2A4.7 4.7 0 0 1 12 6.4a4.7 4.7 0 0 1 8.5 2.8C20.5 15 12 20 12 20ZM6.5 11.5H9l1.5-2.5 2.5 5 1.5-2.5h3",
    ),
  },
  "📚": {
    label: "Book",
    Icon: draw(
      "M12 6.5C10 5 7 4.5 3.5 4.75v13.5c3.5-.25 6.5.25 8.5 1.75 2-1.5 5-2 8.5-1.75V4.75C17 4.5 14 5 12 6.5ZM12 6.5V20",
    ),
  },
  "🛍": {
    label: "Shopping bag",
    Icon: draw(
      "M5.5 8h13l1 10.8a1.5 1.5 0 0 1-1.5 1.7H6a1.5 1.5 0 0 1-1.5-1.7L5.5 8ZM8.5 11V7a3.5 3.5 0 0 1 7 0v4",
    ),
  },
  "🔁": { label: "Repeat", Icon: IconRepeat },
  "💅": {
    label: "Personal care",
    Icon: draw(
      "M12 3.5s6 6 6 10.5a6 6 0 0 1-12 0C6 9.5 12 3.5 12 3.5ZM9 14.5a3 3 0 0 0 2.5 2.9",
    ),
  },
  "🐶": {
    label: "Pet",
    Icon: draw(
      "M12 12c-2.8 0-5.5 3-5.5 5.4 0 1.6 1.2 2.6 2.8 2.6 1 0 1.8-.5 2.7-.5s1.7.5 2.7.5c1.6 0 2.8-1 2.8-2.6C17.5 15 14.8 12 12 12Z",
      <>
        <ellipse cx="9" cy="6" rx="1.6" ry="2.2" />
        <ellipse cx="15" cy="6" rx="1.6" ry="2.2" />
        <ellipse cx="4.6" cy="11" rx="1.5" ry="2" />
        <ellipse cx="19.4" cy="11" rx="1.5" ry="2" />
      </>,
    ),
  },
  "🎁": {
    label: "Gift",
    Icon: draw(
      "M5 12v7a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-7M12 8v12.5M12 8S10.8 3.5 8.3 3.5a2.25 2.25 0 0 0 0 4.5H12Zm0 0s1.2-4.5 3.7-4.5a2.25 2.25 0 0 1 0 4.5H12Z",
      <rect x="3.5" y="8" width="17" height="4" rx="1" />,
    ),
  },
  "✈": {
    label: "Plane",
    Icon: draw("M20.5 3.5 3.5 10l6.5 4M20.5 3.5 14 20.5l-4-6.5M20.5 3.5 10 14"),
  },
  "💼": {
    label: "Briefcase",
    Icon: draw(
      "M8.5 7.5V6A1.5 1.5 0 0 1 10 4.5h4A1.5 1.5 0 0 1 15.5 6v1.5M3 12.5c5.5 2.5 12.5 2.5 18 0M12 13.5v1.5",
      <rect x="3" y="7.5" width="18" height="12" rx="2.5" />,
    ),
  },
  "💻": {
    label: "Laptop",
    Icon: draw(
      "M2.5 19h19",
      <rect x="4.5" y="5" width="15" height="10.5" rx="2" />,
    ),
  },
  "📈": {
    label: "Growth",
    Icon: draw("M3.5 17 9.5 11l4 4 7-7.5M15 7.5h5.5V13"),
  },
  "🤝": {
    label: "Commission",
    Icon: draw(
      "M18 6 6 18",
      <>
        <circle cx="7.5" cy="7.5" r="2.5" />
        <circle cx="16.5" cy="16.5" r="2.5" />
      </>,
    ),
  },
  "🏪": {
    label: "Store",
    Icon: draw(
      "M5 12v7.5h14V12M4.5 4.5h15l1.5 5a2.25 2.25 0 0 1-4.5 0 2.25 2.25 0 0 1-4.5 0 2.25 2.25 0 0 1-4.5 0 2.25 2.25 0 0 1-4.5 0l1.5-5ZM10 19.5V15h4v4.5",
    ),
  },
  "✨": { label: "Sparkles", Icon: IconSparkles },
  "🎯": { label: "Target", Icon: IconTarget },
  "🛟": {
    label: "Emergency fund",
    Icon: draw(
      "m6 6 3.6 3.6M14.4 14.4 18 18M18 6l-3.6 3.6M9.6 14.4 6 18",
      <>
        <circle cx="12" cy="12" r="8.5" />
        <circle cx="12" cy="12" r="3.5" />
      </>,
    ),
  },
  "🎓": {
    label: "Graduation",
    Icon: draw(
      "M2.5 9.5 12 5l9.5 4.5L12 14 2.5 9.5ZM6.5 11.5V16c1.5 1.7 3.3 2.5 5.5 2.5s4-.8 5.5-2.5v-4.5M21.5 9.5V15",
    ),
  },
  "🚗": {
    label: "Car",
    Icon: draw(
      "M3.5 17v-4.5L5.8 7.2A1.5 1.5 0 0 1 7.2 6.3h9.6a1.5 1.5 0 0 1 1.4.9l2.3 5.3V17h-17ZM3.5 12.5h17M7 14.8h.01M17 14.8h.01M6 17v2M18 17v2",
    ),
  },
  "💍": {
    label: "Ring",
    Icon: draw(
      "m9 3.5-2 2.5 5 3.5 5-3.5-2-2.5H9Z",
      <circle cx="12" cy="15" r="5.5" />,
    ),
  },
  "🏖": {
    label: "Beach",
    Icon: draw(
      "M12 11v9.5M3.5 11a8.5 7.5 0 0 1 17 0H3.5ZM6 20.5h12M12 3.5V2.5",
    ),
  },
};

const VARIATION = /️/g; // "✈️" y "✈" son la misma clave
const glyph = (icon: string): Glyph =>
  GLYPHS[icon.replace(VARIATION, "")] ?? { label: "Tag", Icon: IconTag };

/** El dibujo de una categoría o meta; `fallback` si no tiene ícono elegido. */
export function CategoryIcon({
  icon,
  className = "size-5",
  fallback = null,
}: {
  icon: string | null | undefined;
  className?: string;
  fallback?: ReactNode;
}) {
  if (!icon) return fallback;
  const { Icon } = glyph(icon);
  return <Icon className={`shrink-0 ${className}`} />;
}

/** Cuadrícula para elegir un ícono. Tocar el elegido lo quita. */
export function IconPicker({
  icons,
  value,
  onChange,
}: {
  icons: readonly string[];
  value: string;
  onChange: (icon: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {icons.map((icon) => {
        const on = value.replace(VARIATION, "") === icon.replace(VARIATION, "");
        return (
          <button
            key={icon}
            type="button"
            aria-pressed={on}
            aria-label={`Icon: ${glyph(icon).label}`}
            title={glyph(icon).label}
            onClick={() => onChange(on ? "" : icon)}
            className={`grid size-11 place-items-center rounded-xl border transition ${
              on
                ? "gem border-transparent"
                : "border-line bg-surface-2 text-ink-2 hover:border-accent hover:text-ink"
            }`}
          >
            <CategoryIcon icon={icon} />
          </button>
        );
      })}
    </div>
  );
}
