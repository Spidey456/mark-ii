// La respuesta de una acción de formulario: un error general y errores por campo. Si se
// guardó, la acción REDIRIGE con ?saved=… (aviso) y la pantalla vuelve a dibujarse con datos
// nuevos: los formularios reciben un `key` nuevo y se vacían solos.
// Vive en lib/ porque la usan el servidor (acciones) y la interfaz (componentes).

export interface FormState {
  error: string | null;
  fields: Record<string, string>;
}

export const EMPTY_FORM: FormState = { error: null, fields: {} };

export type FormAction = (
  prev: FormState,
  form: FormData,
) => Promise<FormState>;
