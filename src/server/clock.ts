// "¿Qué día es hoy?" — el ÚNICO lugar donde la app lee el reloj (ESLint lo exige).
//
// En Mark II "hoy" depende de la zona horaria de cada usuario. `connection()` le dice a Next
// que esto ocurre en el momento de la petición y no debe pre-generarse (Cache Components).
import "server-only";

import { connection } from "next/server";
import { localDate, localHour, monthOf } from "@/domain/dates";
import type { IsoDate, Month } from "@/domain/types";

export async function today(timeZone: string): Promise<IsoDate> {
  await connection();
  return localDate(new Date(), timeZone);
}

/** La hora local del usuario (0–23): para saludar con "buenos días" o "buenas noches". */
export async function currentHour(timeZone: string): Promise<number> {
  await connection();
  return localHour(new Date(), timeZone);
}

export async function currentMonth(timeZone: string): Promise<Month> {
  return monthOf(await today(timeZone));
}
