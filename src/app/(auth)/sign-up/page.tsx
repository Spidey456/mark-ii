import type { Metadata } from "next";
import Link from "next/link";
import { GoogleButton, SignUpForm } from "@/components/auth-forms";
import { Divider } from "@/components/ui";
import { signInWithGoogle, signUp } from "../actions";

export const metadata: Metadata = { title: "Create your account" };

export default function SignUpPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Start fresh</h1>
        <p className="text-ink-2">
          Your own space for income, spending, savings and goals. Free, and set
          up your way.
        </p>
      </div>
      <GoogleButton action={signInWithGoogle} />
      <Divider>or with email</Divider>
      <SignUpForm action={signUp} />
      <p className="text-center text-sm text-ink-2">
        Already have an account?{" "}
        <Link
          href="/sign-in"
          className="font-semibold text-accent hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
