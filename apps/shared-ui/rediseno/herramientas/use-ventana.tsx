import { useRef, useState, type ReactNode } from 'react';
import { Boton, Nota, diaRenovacion, porcentajeUsado, type SaldoVentana } from '../index.ts';
import type { FaltaCampo } from './tipos.ts';

const fallaEnvio = 'No pudimos iniciar la propuesta. Lo que elegiste sigue acá; volvé a intentar.';

/**
 * Cómo se recorre y se envía la ventana de una herramienta: las partes se tocan en cualquier orden, lo que falta lleva a su
 * parte, el botón principal está siempre a la vista y, si el envío falla, nada se pierde.
 */
export function useVentanaPartes({ partes, parteDe, faltas, ok, saldo, ocupado = false, espera, error, onEnviar, onClose }: {
  /** Cuántas partes tiene y en cuál está cada campo. */
  partes: number; parteDe: (campo: string) => number; faltas: () => FaltaCampo[];
  /** El texto del botón principal. */
  ok: string; saldo?: SaldoVentana | null; ocupado?: boolean; error?: string | null;
  /** Por qué no se puede enviar todavía; lo demás sigue disponible. */
  espera?: string;
  /** Devuelve si el pedido salió: entonces la ventana se cierra. */
  onEnviar: () => Promise<boolean>; onClose: () => void;
}) {
  const marco = useRef<HTMLDivElement>(null), [parte, setParte] = useState(0), [faltan, setFaltan] = useState<FaltaCampo[]>([]);
  const [enviando, setEnviando] = useState(false), [falla, setFalla] = useState(''), [avisoSaldo, setAvisoSaldo] = useState(false);
  const trabado = ocupado || enviando, s = saldo?.estado.snapshot, usado = s ? porcentajeUsado(s) : null, sinSaldo = usado !== null && usado >= 100;
  const enfocar = (campo?: string) => requestAnimationFrame(() => marco.current
    ?.querySelector<HTMLElement>(`${campo ? `[data-campo="${campo}"] ` : ''}:is(input, textarea, button):not(:disabled)`)?.focus());
  const irA = (destino: number, campo?: string) => { setParte(destino); enfocar(campo); };
  async function enviar() {
    const lista = faltas().sort((a, b) => parteDe(a.campo) - parteDe(b.campo));
    setFaltan(lista);
    if (lista.length) return irA(parteDe(lista[0].campo), lista[0].campo);
    if (sinSaldo) return setAvisoSaldo(true);
    if (trabado || espera) return;
    setEnviando(true); setFalla('');
    try { if (await onEnviar()) onClose(); else setFalla(fallaEnvio); } catch { setFalla(fallaEnvio); } finally { setEnviando(false); }
  }
  const avisos: ReactNode = <>
    {espera && <Nota tono="info">{espera}</Nota>}
    {(falla || error) && <Nota tono="error" rol="alert">{falla || error}</Nota>}
    {avisoSaldo && sinSaldo && s && <Nota tono="aviso" rol="alert" como="div" titulo="Usaste todo tu saldo de IA de este mes">
      <p>{`Foxy vuelve a responder el ${diaRenovacion(s.renewsAt)}. Lo que elegiste queda en su lugar.`}</p>
      <Boton tamano="ch" onClick={() => saldo!.ver()}>Ver en qué lo usé</Boton>
    </Nota>}
  </>;
  const pie: ReactNode = <>
    <p>{usado === null ? 'Usa saldo de IA.' : `Usa saldo de IA. Llevás el ${usado} % de este mes.`}</p>
    <Boton disabled={trabado} onClick={() => (parte ? irA(parte - 1) : onClose())}>{parte ? 'Volver' : 'Cancelar'}</Boton>
    {parte < partes - 1 && <Boton disabled={trabado} onClick={() => irA(parte + 1)}>Seguir</Boton>}
    <Boton variante="primario" ocupado={trabado} disabled={!!espera} onClick={() => void enviar()}>{ok}</Boton>
  </>;
  return {
    marco, parte, irA, trabado, avisos, pie,
    faltaDe: (campo: string) => faltan.find(item => item.campo === campo)?.texto,
    /** Al cambiar un campo, su aviso y el del envío anterior dejan de valer. */
    cambio: (...campos: string[]) => { setFaltan(actual => actual.filter(item => !campos.includes(item.campo))); setFalla(''); },
  };
}
