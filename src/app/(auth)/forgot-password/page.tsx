import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/components/auth-forms";
import { requestPasswordReset } from "../actions";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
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
