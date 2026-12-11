'use client';
import { useMemo, useState } from 'react';
import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { ClassroomCreationContext } from '../../../../../../src/core/contracts/academic-context.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import type { Topic, Unit } from '../../../../../../src/core/contracts/curriculum.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import { Boton, EstadoVacio, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import type { ResourcePresentation, TipoRelacion } from './recorrido.ts';
import { RelacionarConTema } from './RelacionarConTema.tsx';
import { TemaRecorrido } from './TemaRecorrido.tsx';
import { avance, dado, estadoTema, estadoUnidad, recursosDelTema, resumenRecursos, temaActual, textoEstadoTema, textoEstadoUnidad } from './recorrido.ts';
import { usePlanProgress } from './use-plan-progress.ts';
import { usePlanWorkspace } from './use-plan-workspace.ts';

type Props = ResourcePresentation & {
  api: ClassroomClient; room: Detail; reload: () => Promise<void>; onOpenActivity?: (id: string) => void; onOpenMaterial?: (id: string) => void;
  selectedTopicId?: string; onSelectTopic?: (id: string) => void;
  onCreateActivity?: (context: ClassroomCreationContext) => void; onAddMaterial?: (context: ClassroomCreationContext) => void;
};

/** «2 materiales relacionados · 1 relación quitada con «Tema».», o nada si no cambió nada. */
function avisoDeRelacion(tipo: TipoRelacion, { mas, menos }: { mas: number; menos: number }, tema: string) {
  const nombre = tipo === 'materiales' ? (mas === 1 ? 'material relacionado' : 'materiales relacionados') : (mas === 1 ? 'actividad relacionada' : 'actividades relacionadas');
  const partes = [mas ? `${mas} ${nombre}` : '', menos ? `${menos} ${menos === 1 ? 'relación quitada' : 'relaciones quitadas'}` : ''].filter(Boolean);
  return partes.length ? `${partes.join(' · ')} con «${tema}».` : '';
}

const claveUnidad = (unit: Unit, index: number) => unit.id ?? `u${index}`;
const claveTema = (topic: Topic, unit: number, index: number) => topic.id ?? `t${unit}-${index}`;

/**
 * El plan como recorrido (parte 5c.2): dónde está el grupo, qué se dio y qué viene. Las unidades se pliegan y cada tema se
 * abre en su lugar con sus materiales y actividades. Las reglas de marcado son las del plan anterior (usePlanProgress).
 */
export function PlanRecorrido({ api, room, reload, onOpenActivity, onOpenMaterial, selectedTopicId, onSelectTopic, onCreateActivity, onAddMaterial,
  canPreviewMaterial, activityTypeLabels }: Props) {
  const progreso = usePlanProgress(api, room, reload);
  const recursos = usePlanWorkspace(api, room);
  const teacher = room.role === 'teacher';
  const actual = temaActual(room.units);
  const lugares = useMemo(() => room.units.flatMap((unit, u) => unit.topics.map((topic, t) => ({ unit, topic, unidad: claveUnidad(unit, u), tema: claveTema(topic, u, t) }))), [room.units]);
  const total = lugares.length, hechos = lugares.filter(lugar => dado(lugar.topic)).length;
  // Lo que se abre o cierra a mano vale mientras el tema elegido de afuera (por ejemplo, desde Inicio) siga siendo el mismo;
  // si la pantalla recuerda el elegido, elegir un tema lo cambia y el recorrido sigue a ése.
  const [cierre, setCierre] = useState<{ para?: string; tema: string | null }>();
  const elegido = selectedTopicId ? lugares.find(lugar => lugar.topic.id === selectedTopicId)?.tema : undefined;
  const porDefecto = elegido ?? lugares.find(lugar => lugar.topic === actual?.topic)?.tema ?? null;
  const abierto = cierre && cierre.para === selectedTopicId ? cierre.tema : porDefecto;
  // Una unidad empieza abierta si tiene el tema que se abre solo (o es la primera, si no hay); después manda lo que se toca.
  const unidadInicial = lugares.find(lugar => lugar.tema === porDefecto)?.unidad ?? lugares[0]?.unidad;
  const [tocadas, setTocadas] = useState<ReadonlyMap<string, boolean>>(new Map());
  const unidadVisible = (clave: string) => tocadas.get(clave) ?? clave === unidadInicial;
  // Fija el tema abierto y su unidad, para que no salten cuando «Estamos acá» se mueve.
  const fijar = (lugar: (typeof lugares)[number]) => {
    setCierre({ para: selectedTopicId, tema: lugar.tema });
    setTocadas(actuales => new Map(actuales).set(lugar.unidad, true));
  };
  const abrir = (lugar: (typeof lugares)[number], alternar = true) => {
    if (alternar && abierto === lugar.tema) { setCierre({ para: selectedTopicId, tema: null }); return; }
    fijar(lugar);
    if (lugar.topic.id) onSelectTopic?.(lugar.topic.id);
  };
  // Marcar un tema lo deja abierto aunque deje de ser el actual.
  const marcar = (lugar: (typeof lugares)[number]) => progreso.setTopicState
    && ((id: string, status: 'PENDING' | 'TAUGHT') => { fijar(lugar); return progreso.setTopicState!(id, status); });
  // «Ir a ese tema» abre el tema y, después de dibujarlo, lleva el foco y la vista a su cabecera.
  const irA = (lugar: (typeof lugares)[number]) => {
    abrir(lugar, false);
    globalThis.setTimeout(() => {
      const cabecera = globalThis.document?.getElementById(`plan-tema-${lugar.tema}`);
      cabecera?.focus({ preventScroll: true });
      cabecera?.scrollIntoView({ behavior: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    }, 0);
  };
  // Relacionar con un tema (AU-5, 5d.4): qué tema y qué tipo se está eligiendo, y el aviso de lo que cambió.
  const [relacion, setRelacion] = useState<{ topicId: string; tipo: TipoRelacion } | null>(null);
  const [avisoRelacion, setAvisoRelacion] = useState('');
  const temaRelacion = relacion ? lugares.find(lugar => lugar.topic.id === relacion.topicId)?.topic : undefined;
  const plegar = (clave: string) => setTocadas(actuales => new Map(actuales).set(clave, !unidadVisible(clave)));

  if (!total) return <section className="fmr-plan" aria-label="Plan de estudio">
    <EstadoVacio foxy="libros" titulo="El aula todavía no tiene temas">Cuando se agreguen unidades y temas, vas a verlos acá.</EstadoVacio>
  </section>;
  const lugarActual = lugares.find(lugar => lugar.topic === actual?.topic);
  return <section className="fmr-plan" aria-label="Plan de estudio">
    <div className="fmr-plan-hoy fmr-oscuro">
      <div className="fmr-plan-hoy-txt">
        <p>{actual ? (teacher ? 'Tu grupo va por' : 'Ahora están viendo') : 'Plan completo'}</p>
        <h3>{actual ? actual.topic.name : 'Ya dieron todos los temas'}</h3>
        {actual ? <p>Unidad {room.units.indexOf(actual.unit) + 1} · {actual.unit.name}</p> : null}
      </div>
      <div className="fmr-plan-av">
        <div className="fmr-plan-seg" role="img" aria-label={`${hechos} de ${total} temas dados`}>
          {room.units.map((unit, u) => <i key={claveUnidad(unit, u)} style={{ flexGrow: Math.max(unit.topics.length, 1) }}><b style={{ width: `${avance(unit) * 100}%` }} /></i>)}
        </div>
        <p><b>{hechos} de {total}</b> temas dados · {room.units.length} {room.units.length === 1 ? 'unidad' : 'unidades'}</p>
      </div>
      {lugarActual ? <Boton tamano="ch" onClick={() => irA(lugarActual)}><FoxmindIcon name="arrow-right" />Ir a ese tema</Boton> : null}
    </div>
    {!teacher && room.units.some(unit => unit.topics.length > 0)
      ? <a className={claseBoton({ tamano: 'ch' })} href={`/carpetas-de-estudio?crear=1&aula=${encodeURIComponent(room.id)}`}><FoxmindIcon name="book" />Crear carpeta de estudio</a> : null}
    {progreso.error ? <div className="fmr-plan-aviso" data-tipo="error" role="alert">{progreso.error}
      {progreso.reloadNeeded ? <Boton tamano="ch" disabled={progreso.busy} onClick={() => void progreso.retryReload()}>Actualizar Plan</Boton> : null}</div> : null}
    {progreso.busy ? <p className="fmr-plan-aviso" role="status">Guardando avance…</p> : null}
    {progreso.notice || (progreso.undo && progreso.writable) ? <div className="fmr-plan-aviso" data-tipo="ok">
      {progreso.notice ? <p role="status"><span>{progreso.notice}</span>{progreso.undo ? <> <strong>{progreso.undo.name}</strong></> : null}</p> : null}
      {progreso.undo && progreso.writable ? <Boton tamano="ch" disabled={progreso.busy} onClick={() => void progreso.undoChange()}>Deshacer avance</Boton> : null}
    </div> : null}
    {avisoRelacion ? <p className="fmr-plan-aviso" data-tipo="ok" role="status">{avisoRelacion}</p> : null}
    {relacion && temaRelacion?.id && recursos.data && progreso.writable ? <RelacionarConTema api={api} room={room} topic={{ ...temaRelacion, id: temaRelacion.id }}
      tipo={relacion.tipo} data={recursos.data} activityTypeLabels={activityTypeLabels} onClose={() => setRelacion(null)}
      onSaved={async cambios => {
        setAvisoRelacion(avisoDeRelacion(relacion.tipo, cambios, temaRelacion.name));
        setRelacion(null);
        await reload();
      }} /> : null}
    <div className="fmr-plan-rec">
      {room.units.map((unit, u) => {
        const clave = claveUnidad(unit, u), estado = estadoUnidad(unit, actual), plegada = !unidadVisible(clave);
        return <section key={clave} className="fmr-unidad" data-estado={estado} aria-labelledby={`plan-unidad-${clave}`}>
          <h3 className="fmr-unidad-titulo">
            <button type="button" id={`plan-unidad-${clave}`} className="fmr-unidad-cab" aria-expanded={!plegada} aria-controls={`plan-unidad-${clave}-temas`} onClick={() => plegar(clave)}>
              <span className="fmr-unidad-n" aria-hidden="true">{estado === 'terminada' ? <FoxmindIcon name="check" /> : u + 1}</span>
              <span className="fmr-unidad-txt"><small>Unidad {u + 1} · {textoEstadoUnidad[estado]}</small><strong>{unit.name}</strong></span>
              <span className="fmr-unidad-prog"><span className="fmr-barra" aria-hidden="true"><i style={{ width: `${avance(unit) * 100}%` }} /></span>
                <small>{unit.topics.filter(dado).length} de {unit.topics.length} {unit.topics.length === 1 ? 'tema' : 'temas'}</small></span>
              <FoxmindIcon name="chevron-down" />
            </button>
          </h3>
          {plegada ? null : <div id={`plan-unidad-${clave}-temas`}>
            {unit.topics.length ? <ol className="fmr-recorrido">{unit.topics.map((topic, t) => {
              const lugar = lugares.find(item => item.topic === topic)!, esAbierto = abierto === lugar.tema, estadoPaso = estadoTema(topic, actual);
              const propios = recursos.data ? recursosDelTema(recursos.data, unit, topic) : undefined;
              const resumen = resumenRecursos(propios && { materials: propios.materials.length, activities: propios.activities.length });
              return <li key={lugar.tema} className="fmr-paso" data-estado={estadoPaso} data-abierto={esAbierto || undefined}>
                <button type="button" id={`plan-tema-${lugar.tema}`} className="fmr-paso-cab" data-topic-choice={topic.id} aria-expanded={esAbierto}
                  aria-controls={`plan-tema-${lugar.tema}-cuerpo`} onClick={() => abrir(lugar)}>
                  <span className="fmr-paso-p" aria-hidden="true">{dado(topic) ? <FoxmindIcon name="check" /> : null}</span>
                  <span className="fmr-paso-txt"><strong id={`plan-tema-${lugar.tema}-nombre`}>{topic.name}</strong>{resumen ? <small>{resumen}</small> : null}</span>
                  <span className="fmr-etq" data-tipo={estadoPaso}>{textoEstadoTema[estadoPaso]}</span>
                  <FoxmindIcon name="chevron-down" />
                </button>
                {esAbierto ? <div id={`plan-tema-${lugar.tema}-cuerpo`} className="fmr-paso-cuerpo" role="region" aria-labelledby={`plan-tema-${lugar.tema}-nombre`}>
                  {/* Sin hooks: se llama como función, igual que el plan anterior lo hacía con sus filas. */}
                  {TemaRecorrido({ api, topic, recursos: propios, error: recursos.error, onRetry: recursos.retry, teacher, writable: progreso.writable,
                    busy: progreso.busy || progreso.reloadNeeded, creationContext: unit.id && topic.id ? { unitId: unit.id, topicIds: [topic.id] } : null,
                    canPreviewMaterial, activityTypeLabels, onOpenMaterial, onOpenActivity: onOpenActivity ?? (() => {}),
                    onAddMaterial, onCreateActivity, onTopicState: marcar(lugar) || undefined,
                    onRelate: topic.id && recursos.data ? tipo => { setAvisoRelacion(''); setRelacion({ topicId: topic.id!, tipo }); } : undefined })}
                </div> : null}
              </li>;
            })}</ol> : <p className="fmr-paso-vacio">Todavía no hay temas en esta unidad.</p>}
          </div>}
        </section>;
      })}
    </div>
  </section>;
}
