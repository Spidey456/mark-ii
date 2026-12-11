"use client";
// "¿Qué es esto?": explica un término financiero en una frase, sin sacarte de la pantalla.
// Usa la API nativa de popover del navegador: se abre con el botón, se cierra tocando fuera
// o con Escape, queda por encima de todo y no necesita librerías.

import { useId, type ReactNode } from "react";
import { IconInfo } from "./icons";

export function InfoTip({
  title,
  children,
  onAccent = false,
}: {
  title: string;
  children: ReactNode;
  /** Sobre la tarjeta violeta: el ícono usa el color de texto de esa tarjeta. */
  onAccent?: boolean;
}) {
  const id = useId();
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-label={`What is “${title}”?`}
        className={`-my-1 inline-grid size-7 place-items-center rounded-full transition ${
          onAccent
            ? "text-accent-ink-2 hover:bg-hero-chip hover:text-accent-ink"
            : "text-muted hover:bg-surface-2 hover:text-ink-2"
        }`}
      >
        <IconInfo className="size-4" />
      </button>
      {/* Solo <span>: el botón suele ir dentro de un <p>, y un <div> ahí es HTML inválido
          (el navegador lo "corrige" y la hidratación falla). */}
      <span
        id={id}
        popover="auto"
        className="glass m-auto w-[min(22rem,calc(100vw-2rem))] rounded-card p-5 text-left text-ink shadow-card [--glass-card:var(--surface)]! [--glass-low:var(--surface)]! backdrop:bg-black/30"
      >
        <span className="block font-semibold">{title}</span>
        <span className="mt-1.5 block text-sm leading-relaxed font-normal text-ink-2">
          {children}
        </span>
        <button
          type="button"
          popoverTarget={id}
          popoverTargetAction="hide"
          className="pane mt-4 inline-flex min-h-10 items-center rounded-full px-4 text-sm font-semibold"
        >
          Got it
        </button>
      </span>
    </>
  );
}
