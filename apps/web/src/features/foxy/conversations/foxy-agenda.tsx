import { useRef, useState } from 'react';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Boton, Campo, Dialogo, Nota, useAvisosSiHay } from '../../../../../shared-ui/rediseno/index.ts';

// Corte 9, parte 9f.2 (FX-8): sumar un plan de clase a la agenda. Foxy pide la fecha y la hora; la duración sale del plan.
// El evento lo crea la capa de aplicación con el alta actual de Agenda, sin un contrato nuevo.

export type CitaAgenda = { fecha: string; hora: string; id: string };
export type ResultadoAgenda = { ok: true; fecha: string; href: string } | { ok: false; error: string };

const hoy = () => { const ahora = new Date(); return `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${String(ahora.getDate()).padStart(2, '0')}`; };
const fechaLarga = (fecha: string) => new Date(`${fecha}T12:00:00Z`).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const nuevoId = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`);

/** «Sumar a la agenda»: el botón, el diálogo con la fecha y la hora, y el aviso con el acceso a Agenda. */
export function SumarAgenda({ titulo, minutos, onSumar, onIr }: {
  titulo: string; minutos: number;
  onSumar: (cita: CitaAgenda) => Promise<ResultadoAgenda>;
  onIr?: (href: string) => void;
}) {
  const [abierto, setAbierto] = useState(false), [fecha, setFecha] = useState(hoy), [hora, setHora] = useState('08:00');
  const [ocupado, setOcupado] = useState(false), [error, setError] = useState(''), [hecho, setHecho] = useState<{ fecha: string; href: string } | null>(null);
  const avisar = useAvisosSiHay();
  // Un mismo evento por diálogo: reintentar tras una respuesta incierta no duplica la clase.
  const id = useRef(nuevoId());
  const abrir = () => { id.current = nuevoId(); setError(''); setHecho(null); setAbierto(true); };
  const sumar = async () => {
    if (ocupado) return;
    setOcupado(true); setError('');
    const resultado = await onSumar({ fecha, hora, id: id.current }).catch((): ResultadoAgenda => ({ ok: false, error: 'No pudimos sumar la clase a tu agenda. Volvé a intentar.' }));
    setOcupado(false);
    if (!resultado.ok) { setError(resultado.error); return; }
    setAbierto(false);
    if (!avisar) { setHecho({ fecha: resultado.fecha, href: resultado.href }); return; }
    avisar({ tipo: 'ok', titulo: 'Sumamos la clase a tu agenda', texto: `${fechaLarga(resultado.fecha)}, ${hora}.`,
      ...(onIr ? { accion: { label: 'Ver agenda', fn: () => onIr(resultado.href) } } : {}) });
  };
  return <>
    <Boton tamano="ch" onClick={abrir}><FoxmindIcon name="calendar" />Sumar a la agenda</Boton>
    {hecho && <span className="fmr-foxy-agenda" role="status">
      Sumamos la clase a tu agenda: {fechaLarga(hecho.fecha)}, {hora}.
      {onIr && <Boton tamano="ch" variante="plano" onClick={() => onIr(hecho.href)}>Ver agenda</Boton>}
    </span>}
    {abierto && <Dialogo titulo="Sumar a la agenda" sub={`${titulo} · ${minutos} minutos`} onClose={() => { if (!ocupado) setAbierto(false); }} pie={<>
      <Boton variante="plano" disabled={ocupado} onClick={() => setAbierto(false)}>Cancelar</Boton>
      <Boton variante="primario" ocupado={ocupado} disabled={!fecha || !hora} onClick={() => void sumar()}>Sumar la clase</Boton>
    </>}>
      <Campo id="foxy-agenda-fecha" label="Fecha" type="date" required value={fecha} onChange={event => setFecha(event.target.value)} />
      <Campo id="foxy-agenda-hora" label="Hora de inicio" type="time" required value={hora} onChange={event => setHora(event.target.value)}
        ayuda={`La clase dura ${minutos} minutos, como el plan. Después podés cambiarla en Agenda.`} />
      {error && <Nota tono="error">{error}</Nota>}
    </Dialogo>}
  </>;
}
