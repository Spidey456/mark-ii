// ¿A dónde mandar a alguien que abrió un enlace de correo? Lógica pura (sin red), probada.
//
// Los enlaces llegan de dos formas:
//   • ?code=…        Plantillas POR DEFECTO de Supabase ({{ .ConfirmationURL }}). Supabase ya
//                    verificó el token y entrega un código PKCE: solo se convierte en sesión
//                    en el MISMO navegador donde se pidió el correo (lleva un secreto en cookie).
//   • ?token_hash=…  Plantillas PROPIAS (requieren SMTP propio). Funcionan en cualquier
//                    dispositivo. Se mantienen soportadas para cuando se configure SMTP.

export type LinkKind = "signup" | "recovery";

export type LinkOutcome =
  /** Hay sesión. `recovery` = el enlace era para restablecer la contraseña. */
  | { ok: true; recovery: boolean; emailChange?: boolean }
  /** Código válido de Supabase, pero el secreto PKCE no está: se abrió en otro navegador. */
  | { ok: false; reason: "other-browser" }
  /** Vencido, ya usado, incompleto o falso. */
  | { ok: false; reason: "invalid" };

export function destinationFor(kind: LinkKind, outcome: LinkOutcome): string {
  if (outcome.ok) {
    if (outcome.recovery) return "/reset-password";
    if (outcome.emailChange) return "/settings";
    return "/welcome"; // la bienvenida manda al inicio si ya estaba hecha
  }
  if (outcome.reason === "other-browser") {
    // Registro: Supabase YA confirmó el correo al abrir el enlace; solo falta iniciar sesión
    // aquí. Recuperación: por seguridad debe completarse en el navegador que la pidió.
    return kind === "signup"
      ? "/sign-in?notice=confirmed"
      : "/forgot-password?error=other-browser";
  }
  return kind === "signup"
    ? "/sign-in?error=link"
    : "/forgot-password?error=expired";
}
