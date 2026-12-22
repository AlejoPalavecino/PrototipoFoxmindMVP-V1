import { ConfirmacionComoAviso, Nota } from '../../../../../shared-ui/rediseno/index.ts';

/** Lo que ya se ve en el hilo: se anuncia sólo para el lector de pantalla. */
const enElHilo = new Set(['Respuesta recibida.', 'Tu creación está lista.']);

/** El aviso de la carpeta: lo que salió bien emerge arriba a la derecha y no mueve el chat; lo que falló queda en la página. */
export function AvisoCarpeta({ texto, onMostrado }: { texto: string; onMostrado: () => void }) {
  if (!texto) return null;
  if (enElHilo.has(texto)) return <p role="status" className="fmr-solo-lector">{texto}</p>;
  if (texto.startsWith('No pudimos')) return <Nota tono="aviso">{texto}</Nota>;
  return <ConfirmacionComoAviso texto={texto} onMostrado={onMostrado}><Nota tono="ok">{texto}</Nota></ConfirmacionComoAviso>;
}
