// Plazo para dibujar un PNG en el servidor. Es el único valor: lo usan el esquema y la comparación de aperturas.
export const renderTimeoutMs = 10_000;

// sharp acepta sólo segundos enteros y 0 quita el corte. Redondear hacia arriba deja que decida el plazo en milisegundos.
export function sharpDeadline(timeoutMs: number): { seconds: number } {
  return { seconds: Math.max(1, Math.ceil(timeoutMs / 1000)) };
}
