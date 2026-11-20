"use server";
// Server Actions de autenticación. Todo ocurre en el servidor: la contraseña viaja por HTTPS
// hasta aquí y de aquí a Supabase; el navegador nunca habla directo con Supabase.

import type { AuthError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import {
  email as emailSchema,
  newPassword,
  signInInput,
  signUpInput,
} from "@/lib/validation";
import { currentUser } from "@/server/auth";
import { siteUrl } from "@/server/config";
import { createSupabaseServerClient } from "@/server/supabase";

export interface AuthFormState {
  error: string | null;
  fields: Record<string, string>;
  /** Correo al que se envió un enlace (registro o recuperación). */
  sentTo?: string;
  /** El correo existe pero no está confirmado: se ofrece reenviar el enlace. */
  needsConfirmation?: boolean;
}

const NOT_CONFIGURED: AuthFormState = {
  error: "Sign-in isn't configured on this server yet.",
  fields: {},
};

/** Errores de Supabase → mensajes claros (sin revelar si una cuenta existe o no). */
function friendly(error: AuthError): AuthFormState {
  switch (error.code) {
    case "invalid_credentials":
      return { error: "That email and password don't match.", fields: {} };
    case "email_not_confirmed":
      return {
        error: "Confirm your email first — check your inbox for our link.",
        fields: {},
        needsConfirmation: true,
      };
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return {
        error: "Too many attempts. Wait a minute and try again.",
        fields: {},
      };
    case "weak_password":
      return {
        error: null,
        fields: { password: "Choose a stronger password." },
      };
    // El correo de Supabase gratuito (sin SMTP propio) solo entrega a los miembros de tu
    // organización en Supabase: cualquier otra dirección se rechaza con este código.
    case "email_address_not_authorized":
      return {
        error:
          "We can't send email to that address yet — our email service is still in test mode.",
        fields: {},
      };
    case "email_address_invalid":
      return {
        error: null,
        fields: { email: "That email address isn't valid." },
      };
    case "provider_disabled":
      return { error: "Google sign-in isn't enabled yet.", fields: {} };
    default:
      console.error("auth error", error.code, error.message);
      return { error: "Something went wrong. Please try again.", fields: {} };
  }
}

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  return Object.fromEntries(issues.map((i) => [String(i.path[0]), i.message]));
}

export async function signIn(
  _prev: AuthFormState,
  form: FormData,
): Promise<AuthFormState> {
  const parsed = signInInput.safeParse({
    email: form.get("email"),
    password: form.get("password"),
  });
  if (!parsed.success) {
    return { error: null, fields: fieldErrors(parsed.error.issues) };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NOT_CONFIGURED;

  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return friendly(error);
  redirect("/"); // la página decide: panel o bienvenida
}

export async function signUp(
  _prev: AuthFormState,
  form: FormData,
): Promise<AuthFormState> {
  const parsed = signUpInput.safeParse({
    email: form.get("email"),
    password: form.get("password"),
  });
  if (!parsed.success) {
    return { error: null, fields: fieldErrors(parsed.error.issues) };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NOT_CONFIGURED;

  const { error } = await supabase.auth.signUp({
    ...parsed.data,
    options: { emailRedirectTo: `${siteUrl()}/auth/confirm` },
  });
  if (error && error.code !== "user_already_exists") return friendly(error);
  // Misma respuesta exista o no la cuenta: nadie puede averiguar qué correos están registrados.
  return { error: null, fields: {}, sentTo: parsed.data.email };
}

export async function resendConfirmation(
  _prev: AuthFormState,
  form: FormData,
): Promise<AuthFormState> {
  const parsed = emailSchema.safeParse(form.get("email"));
  if (!parsed.success) return { error: "Enter your email first.", fields: {} };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NOT_CONFIGURED;

  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data,
    options: { emailRedirectTo: `${siteUrl()}/auth/confirm` },
  });
  if (error) return friendly(error);
  return { error: null, fields: {}, sentTo: parsed.data };
}

export async function signInWithGoogle(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/sign-in?error=not-configured");

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${siteUrl()}/auth/callback` },
  });
  if (error || !data.url) redirect("/sign-in?error=google");
  redirect(data.url); // a la pantalla de Google; vuelve a /auth/callback
}

export async function requestPasswordReset(
  _prev: AuthFormState,
  form: FormData,
): Promise<AuthFormState> {
  const parsed = emailSchema.safeParse(form.get("email"));
  if (!parsed.success) {
    return { error: null, fields: { email: "Enter a valid email" } };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NOT_CONFIGURED;

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: `${siteUrl()}/auth/recover`,
  });
  if (
    error?.code === "over_email_send_rate_limit" ||
    error?.code === "over_request_rate_limit"
  ) {
    return friendly(error);
  }
  if (error) console.error("reset error", error.code);
  // Siempre la misma respuesta: no se revela si el correo tiene cuenta.
  return { error: null, fields: {}, sentTo: parsed.data };
}

export async function updatePassword(
  _prev: AuthFormState,
  form: FormData,
): Promise<AuthFormState> {
  const user = await currentUser();
  if (!user) {
    return {
      error: "This reset link has expired. Request a new one.",
      fields: {},
    };
  }
  const parsed = newPassword.safeParse(form.get("password"));
  if (!parsed.success) {
    return {
      error: null,
      fields: { password: parsed.error.issues[0].message },
    };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NOT_CONFIGURED;

  const { error } = await supabase.auth.updateUser({ password: parsed.data });
  if (error?.code === "same_password") {
    return {
      error: null,
      fields: { password: "Pick a different password than before." },
    };
  }
  if (error) return friendly(error);
  redirect("/");
}

export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase?.auth.signOut();
  redirect("/sign-in");
}
