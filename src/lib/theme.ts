// Tema claro / oscuro / "como el sistema".
//
// La preferencia vive en el navegador (localStorage): es del dispositivo, no de la cuenta, y
// así el servidor no necesita leer cookies (las páginas siguen pre-generándose).
// Un script corre en <head> ANTES de pintar y pone data-theme en <html>: no hay destello.

export type ThemePreference = "light" | "dark" | "system";

export const THEME_KEY = "mark2-theme";

/** Colores de la barra del navegador en el celular (igual que --bg de cada tema). */
const BAR = { light: "#f6f5fa", dark: "#0e0d14" };

/**
 * Script en línea (texto, no módulo): se ejecuta antes de que React exista. Expone
 * window.__applyTheme para que el botón aplique el cambio al instante, y sigue los cambios
 * del sistema (si la preferencia es "system") y de otras pestañas.
 */
export const THEME_SCRIPT = `(function(){
var k=${JSON.stringify(THEME_KEY)},mq=window.matchMedia("(prefers-color-scheme: dark)");
function pref(){try{return localStorage.getItem(k)||"system"}catch(e){return "system"}}
function apply(){var p=pref(),d=p==="dark"||(p!=="light"&&mq.matches),r=document.documentElement;
r.setAttribute("data-theme",d?"dark":"light");
var c=d?${JSON.stringify(BAR.dark)}:${JSON.stringify(BAR.light)};
document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute("content",c)});}
apply();mq.addEventListener("change",apply);
window.addEventListener("storage",function(e){if(e.key===k)apply()});
document.addEventListener("DOMContentLoaded",apply);
window.__applyTheme=apply;})();`;

declare global {
  interface Window {
    __applyTheme?: () => void;
  }
}

export function readPreference(): ThemePreference {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

/** Guarda la preferencia y la aplica con una transición suave de colores. */
export function setPreference(preference: ThemePreference) {
  try {
    if (preference === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, preference);
  } catch {
    // Modo privado sin almacenamiento: se aplica igual, solo que no se recuerda.
  }
  const root = document.documentElement;
  root.classList.add("theme-switching");
  if (window.__applyTheme) window.__applyTheme();
  else
    root.setAttribute("data-theme", preference === "dark" ? "dark" : "light");
  window.setTimeout(() => root.classList.remove("theme-switching"), 300);
  window.dispatchEvent(new Event("mark2-theme"));
}

/** El tema que se ve ahora ("light" | "dark"), leído del atributo. */
export function resolvedTheme(): "light" | "dark" {
  return document.documentElement.getAttribute("data-theme") === "dark"
    ? "dark"
    : "light";
}

/** Para useSyncExternalStore: avisa cuando cambia el tema o la preferencia. */
export function subscribeTheme(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  window.addEventListener("mark2-theme", onChange);
  return () => {
    observer.disconnect();
    window.removeEventListener("mark2-theme", onChange);
  };
}
