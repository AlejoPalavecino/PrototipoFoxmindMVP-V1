import { useRef, useState } from 'react';
import type { Invitation } from '../../../../../../src/core/contracts/classrooms.ts';
import { Boton, Dialogo } from '../../../../../shared-ui/rediseno/index.ts';
import { learningCover } from '../../../../../shared-ui/parity-assets.ts';

const fecha = (valor: string) => new Date(valor).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' });
const detalle = (item: Invitation) => [item.teacher, item.subject, item.division].filter(Boolean).join(' · ');
const FALLO = 'No pudimos sumarte. La invitación puede haber cambiado. Volvé a intentarlo.';

/**
 * Invitaciones pendientes del estudiante en Mis aulas (corte 5, parte 5b.1). «Ahora no» sólo la oculta en esta visita:
 * rechazar es una decisión que queda en el historial del docente y la maqueta no la distingue de posponer. Un enlace
 * `?invitacion=` abre esa invitación en un diálogo, como hasta ahora.
 */
export function InvitacionesEnLinea({ items, requested, onAccept }: {
  items: Invitation[]; requested?: string; onAccept: (invitation: Invitation) => Promise<void>;
}) {
  const [ocultas, setOcultas] = useState<string[]>([]);
  const [ocupada, setOcupada] = useState<string | null>(null);
  const [fallo, setFallo] = useState<{ id: string; dialogo: boolean } | null>(null);
  const pedida = requested?.toLowerCase();
  const [abierta, setAbierta] = useState<string | null>(pedida ?? null);
  // Otro enlace de invitación en la misma visita vuelve a abrir el diálogo, sin un efecto que cambie el estado.
  const [vista, setVista] = useState(pedida);
  if (pedida !== vista) { setVista(pedida); if (!ocupada) setAbierta(pedida ?? null); }
  const operando = useRef(false);

  async function sumarme(item: Invitation, dialogo: boolean) {
    if (operando.current) return;
    operando.current = true; setOcupada(item.id); setFallo(null);
    try { await onAccept(item); if (dialogo) setAbierta(null); }
    catch { setFallo({ id: item.id, dialogo }); }
    finally { operando.current = false; setOcupada(null); }
  }

  const visibles = items.filter(item => !ocultas.includes(item.id));
  const enDialogo = items.find(item => item.id.toLowerCase() === abierta);
  if (!visibles.length && !enDialogo) return null;
  return <section className="fmr-invitaciones" aria-label="Invitaciones pendientes">
    {visibles.map(item => <article key={item.id} className="fmr-invitacion">
      <img src={learningCover(item.coverKey)} alt="" width="52" height="52" />
      <span className="fmr-coleccion-crece">
        <strong>Te invitaron a «{item.name}»</strong>
        <small>{detalle(item)}</small>
        <small>Podés sumarte hasta el {fecha(item.expiresAt)}.</small>
        {fallo?.id === item.id && !fallo.dialogo ? <small className="fmr-invitacion-error" role="alert">{FALLO}</small> : null}
      </span>
      <Boton tamano="ch" variante="plano" disabled={ocupada === item.id} onClick={() => setOcultas(actual => [...actual, item.id])}>Ahora no</Boton>
      <Boton tamano="ch" variante="primario" ocupado={ocupada === item.id} onClick={() => void sumarme(item, false)}>Sumarme</Boton>
    </article>)}
    {enDialogo ? <Dialogo titulo="Hay un lugar para vos" sub="Revisá el grupo antes de sumarte." onClose={() => { if (!ocupada) setAbierta(null); }}
      pie={<>
        <Boton variante="plano" disabled={Boolean(ocupada)} onClick={() => setAbierta(null)}>Ahora no</Boton>
        <Boton variante="primario" ocupado={ocupada === enDialogo.id} onClick={() => void sumarme(enDialogo, true)}>Sumarme a esta aula</Boton>
      </>}>
      <VistaPrevia aula={enDialogo} vence={enDialogo.expiresAt} />
      {fallo?.id === enDialogo.id && fallo.dialogo ? <p className="fmr-invitacion-error" role="alert">{FALLO}</p> : null}
    </Dialogo> : null}
  </section>;
}

/** El aula antes de sumarse: portada, nombre, docente, materia, grupo y ciclo. La usan la invitación y el ingreso con código. */
export function VistaPrevia({ aula, vence }: {
  aula: { name: string; subject?: string; division?: string; academicYear?: number; teacher: string; coverKey?: string }; vence?: string;
}) {
  return <div className="fmr-vista-previa">
    <img src={learningCover(aula.coverKey)} alt="" width="64" height="64" />
    <span className="fmr-coleccion-crece">
      <h3>{aula.name}</h3>
      <small>{[`Docente: ${aula.teacher}`, aula.subject, aula.division, aula.academicYear ? `Ciclo ${aula.academicYear}` : ''].filter(Boolean).join(' · ')}</small>
      {vence ? <small>Podés sumarte hasta el {fecha(vence)}.</small> : null}
    </span>
  </div>;
}
