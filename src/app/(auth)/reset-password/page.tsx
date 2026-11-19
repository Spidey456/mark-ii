// Llegas aquí desde el enlace del correo de recuperación: /auth/confirm ya validó el enlace
// y abrió una sesión temporal, con la que puedes elegir la nueva contraseña.

import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth-forms";
import { updatePassword } from "../actions";

export const metadata: Metadata = { title: "Choose a new password" };

export default function ResetPasswordPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Choose a new password
        </h1>
        <p className="text-ink-2">
          Make it one you don&apos;t use anywhere else.
        </p>
      </div>
      <ResetPasswordForm action={updatePassword} />
    </div>
  );
}
