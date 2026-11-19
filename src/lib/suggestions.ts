// Sugerencias para la bienvenida. Viven SOLO en la interfaz: nada de esto se guarda en la base
// hasta que el usuario lo elige. Así se cumple "sin datos predefinidos" sin obligar a nadie a
// escribir todo desde cero.

export interface CategorySuggestion {
  kind: "income" | "expense";
  name: string;
  icon: string;
}

export const CATEGORY_SUGGESTIONS: CategorySuggestion[] = [
  { kind: "income", name: "Salary", icon: "💼" },
  { kind: "income", name: "Freelance", icon: "💻" },
  { kind: "income", name: "Business", icon: "🏪" },
  { kind: "income", name: "Commissions", icon: "🤝" },
  { kind: "income", name: "Investments", icon: "📈" },
  { kind: "income", name: "Gifts received", icon: "🎁" },
  { kind: "expense", name: "Housing", icon: "🏠" },
  { kind: "expense", name: "Groceries", icon: "🛒" },
  { kind: "expense", name: "Eating out", icon: "🍔" },
  { kind: "expense", name: "Transportation", icon: "🚌" },
  { kind: "expense", name: "Utilities", icon: "💡" },
  { kind: "expense", name: "Phone & internet", icon: "📱" },
  { kind: "expense", name: "Entertainment", icon: "🎬" },
  { kind: "expense", name: "Health", icon: "🩺" },
  { kind: "expense", name: "Education", icon: "📚" },
  { kind: "expense", name: "Shopping", icon: "🛍️" },
  { kind: "expense", name: "Subscriptions", icon: "🔁" },
  { kind: "expense", name: "Personal care", icon: "💅" },
];

/** Monedas que se muestran primero (el resto va en orden alfabético debajo). */
export const POPULAR_CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "CAD",
  "MXN",
  "NIO",
  "CRC",
  "GTQ",
  "HNL",
  "DOP",
  "COP",
  "PEN",
  "CLP",
  "ARS",
  "BRL",
];

/**
 * Moneda probable según la región del navegador ("es-NI" → NI → NIO). Solo es una
 * sugerencia preseleccionada: el usuario la confirma o la cambia.
 */
const CURRENCY_BY_REGION: Record<string, string> = {
  US: "USD",
  NI: "NIO",
  MX: "MXN",
  CO: "COP",
  AR: "ARS",
  CL: "CLP",
  PE: "PEN",
  GT: "GTQ",
  HN: "HNL",
  SV: "USD",
  CR: "CRC",
  PA: "USD",
  DO: "DOP",
  EC: "USD",
  BO: "BOB",
  PY: "PYG",
  UY: "UYU",
  BR: "BRL",
  CA: "CAD",
  GB: "GBP",
  ES: "EUR",
  DE: "EUR",
  FR: "EUR",
  IT: "EUR",
  PT: "EUR",
  NL: "EUR",
  IE: "EUR",
  BE: "EUR",
  AT: "EUR",
  JP: "JPY",
  IN: "INR",
  PH: "PHP",
  AU: "AUD",
  NZ: "NZD",
  CH: "CHF",
};

export function currencyForLocale(locale: string | undefined): string | null {
  const region = locale?.split("-")[1]?.toUpperCase();
  return (region && CURRENCY_BY_REGION[region]) || null;
}

export interface CurrencyOption {
  code: string;
  label: string;
}

/** Lista de monedas con su nombre en inglés: populares primero, luego el resto. */
export function currencyOptions(): {
  popular: CurrencyOption[];
  others: CurrencyOption[];
} {
  const names = new Intl.DisplayNames(["en"], { type: "currency" });
  const option = (code: string) => ({
    code,
    label: `${code} — ${names.of(code) ?? code}`,
  });
  const popular = POPULAR_CURRENCIES.map(option);
  const others = Intl.supportedValuesOf("currency")
    .filter((c) => !POPULAR_CURRENCIES.includes(c))
    .map(option)
    .sort((a, b) => a.label.localeCompare(b.label));
  return { popular, others };
}
