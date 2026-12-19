import type { FormEvent } from 'react';

export type AccountSubmit = (path: string, success: string, method?: string) => (event: FormEvent<HTMLFormElement>) => void;

/** La respuesta de la pantalla de cuenta. `field` es el campo al que corresponde el error, si es uno solo. */
export type AccountMessage = { error: boolean; text: string; field?: string };
/** El aviso de las pantallas de acceso: el campo con error lo nombra en `aria-describedby`. */
export const ACCESS_NOTICE = 'acceso-aviso';
/** Marca un campo cuando el error del aviso es suyo. */
export const accessFieldError = (message: AccountMessage | undefined, field: string) =>
  message?.error && message.field === field ? { 'aria-invalid': true, 'aria-describedby': ACCESS_NOTICE } as const : {};
