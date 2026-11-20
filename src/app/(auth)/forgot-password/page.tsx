import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Notice } from "@/components/ui";
import { ForgotPasswordForm } from "@/components/auth-forms";
import { requestPasswordReset } from "../actions";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage({
  searchParams,
}: PageProps<"/forgot-password">) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Forgot it? No stress.
        </h1>
        <p className="text-ink-2">
          Enter your email and we&apos;ll send you a link to choose a new
          password.
        </p>
      </div>
      <Suspense>
        <LinkNotice searchParams={searchParams} />
      </Suspense>
      <ForgotPasswordForm action={requestPasswordReset} />
      <p className="text-center text-sm text-ink-2">
        <Link
          href="/sign-in"
          className="font-semibold text-accent hover:underline"
        >
          Back to sign in
        </Link>
      </p>
    </div>
  );
}

const MESSAGES: Record<string, string> = {
  expired:
    "That reset link has expired or was already used. Request a new one below.",
  // El enlace por defecto de Supabase usa PKCE: solo funciona en el navegador que lo pidió.
  "other-browser":
    "For your security, reset links only work in the browser where you requested them. Request a new one here, on this device.",
};

async function LinkNotice({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { error } = await searchParams;
  const message = typeof error === "string" ? MESSAGES[error] : undefined;
  return message ? <Notice tone="error">{message}</Notice> : null;
}
