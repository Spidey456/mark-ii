"use client";
// Aviso breve después de guardar ("Expense added"). Las acciones redirigen con ?saved=expense;
// este componente muestra el mensaje y QUITA el parámetro de la dirección (sin recargar), así
// recargar la página no vuelve a mostrarlo.

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { IconCheck } from "./icons";

const MESSAGES: Record<string, string> = {
  expense: "Expense added",
  income: "Income added",
  transfer: "Transfer saved",
  payment: "Payment recorded",
  updated: "Changes saved",
  deleted: "Deleted",
  archived: "Archived",
  restored: "Restored",
  account: "Account added",
  category: "Category added",
  categories: "Categories saved",
  recurring: "Recurring item created",
  recorded: "Recorded",
  skipped: "Skipped",
  paused: "Paused",
  resumed: "Resumed",
  goal: "Goal created",
  contribution: "Goal updated",
  debt: "Debt added",
  charge: "Charge added",
  closed: "Marked as paid off",
  reopened: "Debt reopened",
  budget: "Budget created",
};

export function SavedToast() {
  const params = useSearchParams();
  const key = params.get("saved");
  const [message, setMessage] = useState<string | null>(null);

  // 1. Llega ?saved=… → mostrar el mensaje y limpiar la dirección.
  useEffect(() => {
    if (!key) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- se sincroniza con la URL
    setMessage(MESSAGES[key] ?? "Saved");
    const url = new URL(window.location.href);
    url.searchParams.delete("saved");
    window.history.replaceState(window.history.state, "", url);
  }, [key]);

  // 2. Ocultarlo a los 3 s. Va aparte: limpiar la dirección cambia `key` y no debe cancelar esto.
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), 3200);
    return () => clearTimeout(timer);
  }, [message]);

  if (!message) return null;
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-30 flex justify-center px-4 md:bottom-8"
    >
      <p className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-medium text-bg shadow-lg">
        <IconCheck className="size-4" /> {message}
      </p>
    </div>
  );
}
