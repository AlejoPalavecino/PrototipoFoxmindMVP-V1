import type { ReactNode } from 'react';
import type { ActivityDetail } from '../../../../../../src/core/contracts/activities.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Boton, rediseñoFoxy } from '../../../../../shared-ui/rediseno/index.ts';
import { cierre, diaHora, despuesDelCierre } from './fechas-actividad.ts';

export type SituacionEntrega = 'nueva' | 'borrador' | 'entregada' | 'publicada' | 'consulta';
type Datos = {
  activity: ActivityDetail; situacion: SituacionEntrega; cierra?: string | null; entregadaEl?: string | null; archivada: boolean;
  /** El botón que empieza o sigue el trabajo, armado por quien conoce la sesión. */ acciones?: ReactNode;
  ocupado: boolean; onVer: () => void;
};
const escena = (clave: 'exito' | 'libros', ancho: number) => {
  const { src, width, height } = rediseñoFoxy[clave];
  return <img src={src} width={ancho} height={Math.round(ancho * height / width)} alt="" />;
};

/** «Tu entrega» al lado de la consigna: qué falta, cuándo cierra y el paso que sigue. Entregada, festeja y lleva a la devolución. */
export function tuEntrega({ activity, situacion, cierra, entregadaEl, archivada, acciones, ocupado, onVer }: Datos) {
  if (situacion === 'entregada' || situacion === 'publicada') return <section className="fmr-act-tarjeta fmr-act-entrega fmr-act-hecha" aria-label="Tu entrega">
    {escena('exito', 150)}
    <h2>{situacion === 'publicada' ? 'Ya tenés tu devolución' : 'Entregaste tu trabajo'}</h2>
    <p>{entregadaEl ? `Llegó el ${diaHora(entregadaEl, activity.zone).toLowerCase()}. ` : ''}
      {situacion === 'publicada' ? 'Mirá qué salió bien y qué podés mejorar.' : 'Te avisamos cuando tu docente publique la devolución.'}</p>
    {acciones}
    <Boton variante={acciones ? undefined : 'primario'} tamano="gr" ancho disabled={ocupado} onClick={onVer}>{situacion === 'publicada' ? 'Ver devolución' : 'Ver mi entrega'}</Boton>
  </section>;
  return <section className="fmr-act-tarjeta fmr-act-entrega" aria-label="Tu entrega">
    <header><h3>Tu entrega</h3>{situacion === 'consulta' ? <span className="fmr-act-etq">Sólo consulta</span>
      : <span className="fmr-act-etq" data-tono="aviso"><i />{situacion === 'borrador' ? 'Borrador guardado' : 'Sin entregar'}</span>}</header>
    <p className="fmr-act-linea" title={activity.zone}><FoxmindIcon name="clock" />{cierre(cierra, activity.zone)}</p>
    {cierra ? <p className="fmr-ayuda">{despuesDelCierre(cierra, activity.allowLate)}</p> : null}
    {acciones}
    <p className="fmr-ayuda">{situacion === 'consulta' ? archivada ? 'El aula está archivada: podés leer la consigna y tus entregas anteriores.' : 'Esta actividad no recibe entregas ahora.'
      : 'Tu borrador es privado hasta que confirmes la entrega.'}</p>
  </section>;
}

/** «Antes de empezar» de un cuestionario: qué trae, que se puede pausar y que se entrega una vez. */
export function inicioCuestionario({ activity, situacion, cierra, entregadaEl, archivada, acciones, ocupado, onVer, sinResponder }: Datos & { sinResponder?: number }) {
  const total = activity.questions.length, entregado = situacion === 'entregada' || situacion === 'publicada';
  const hechas = situacion === 'borrador' && sinResponder !== undefined ? Math.max(total - sinResponder, 0) : null;
  return <section className="fmr-act-tarjeta fmr-act-quiz" aria-label="Tu entrega">
    {escena(entregado ? 'exito' : 'libros', 170)}
    <div>
      <h2>{entregado ? situacion === 'publicada' ? 'Ya tenés tu devolución' : 'Ya lo resolviste' : situacion === 'borrador' ? 'Lo dejaste por la mitad' : 'Antes de empezar'}</h2>
      {entregado ? <p>{entregadaEl ? `Lo entregaste el ${diaHora(entregadaEl, activity.zone).toLowerCase()}. ` : ''}
        {situacion === 'publicada' ? 'Mirá qué salió bien y qué podés mejorar.' : 'Vas a ver el resultado cuando tu docente lo publique.'}</p>
        : <ul className="fmr-act-quiz-datos">
          {total ? <li><FoxmindIcon name="list-checks" /><span><strong>{total} {total === 1 ? 'pregunta' : 'preguntas'}</strong></span></li> : null}
          <li><FoxmindIcon name="clock" /><span><strong>Sin límite de tiempo.</strong> Podés salir y seguir después.</span></li>
          {cierra ? <li><FoxmindIcon name="calendar" /><span><strong>{cierre(cierra, activity.zone)}.</strong> {despuesDelCierre(cierra, activity.allowLate)}</span></li> : null}
          <li><FoxmindIcon name="refresh" /><span><strong>Un intento.</strong> Podés cambiar las respuestas hasta entregar.</span></li>
        </ul>}
      {hechas !== null && total ? <><div className="fmr-act-avance" aria-hidden="true"><i style={{ width: `${Math.round(hechas * 100 / total)}%` }} /></div>
        <p className="fmr-ayuda">Respondiste {hechas} de {total}.</p></> : null}
      {acciones}
      {entregado ? <Boton variante={acciones ? undefined : 'primario'} tamano="gr" disabled={ocupado} onClick={onVer}>{situacion === 'publicada' ? 'Ver devolución' : 'Ver mi entrega'}</Boton>
        : situacion === 'consulta' ? <p className="fmr-ayuda">{archivada
          ? 'El aula está archivada: es sólo para consultar.' : `${cierre(cierra, activity.zone)}. No recibe entregas ahora.`}</p> : null}
    </div>
  </section>;
}
