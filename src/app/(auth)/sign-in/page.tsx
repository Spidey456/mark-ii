import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GoogleButton, SignInForm } from "@/components/auth-forms";
import { Divider, Notice } from "@/components/ui";
import { resendConfirmation, signIn, signInWithGoogle } from "../actions";

export const metadata: Metadata = { title: "Sign in" };

const MESSAGES: Record<string, string> = {
  link: "That link has expired or was already used. Sign in, or request a new one.",
  google: "Google sign-in didn't finish. Please try again.",
  "not-configured": "Sign-in isn't configured on this server yet.",
};

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
        <p className="text-ink-2">Sign in to see where your money stands.</p>
      </div>
      {/* El aviso lee la URL (?error=…): va dentro de Suspense. */}
      <Suspense>
        <ErrorNotice searchParams={searchParams} />
      </Suspense>
      <GoogleButton action={signInWithGoogle} />
      <Divider>or with email</Divider>
      <SignInForm action={signIn} resendAction={resendConfirmation} />
      <p className="text-center text-sm text-ink-2">
        New here?{" "}
        <Link
          href="/sign-up"
          className="font-semibold text-accent hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}

/** Avisos que llegan por la URL: errores (?error=) o buenas noticias (?notice=). */
const NOTICES: Record<string, string> = {
  confirmed:
    "If you just confirmed your email, you're all set — sign in to continue.",
};

async function ErrorNotice({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { error, notice } = await searchParams;
  const message = typeof error === "string" ? MESSAGES[error] : undefined;
  if (message) return <Notice tone="error">{message}</Notice>;
  const good = typeof notice === "string" ? NOTICES[notice] : undefined;
  return good ? <Notice tone="success">{good}</Notice> : null;
}
