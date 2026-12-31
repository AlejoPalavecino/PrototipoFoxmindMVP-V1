import { useEffect, useRef, useState } from 'react';
import type { ClassroomClient } from '../../../../../../../src/core/contracts/academic-client.ts';
import { foxyToolDetails } from '../../../../../../../src/core/domain/foxy/foxy-tool-lines.ts';
import { FoxmindIcon } from '../../../../../../shared-ui/index.ts';
import { Boton, claseBoton, Nota, plural } from '../../../../../../shared-ui/rediseno/index.ts';
import { CampoCaja, FoxyCapa, OpcionDibujada } from '../../../../../../shared-ui/rediseno/herramientas/index.ts';
import { foxyVentanas, type Classroom, type createFoxyWorkspaceRuntime } from '../../../../features/foxy/index.ts';
import { actividadDesdeFoxyHref, classroomHomeHref } from '../../../navigation/destinations.ts';
import { aulaHref } from '../../../navigation/aula-rutas.ts';
import { rutaFoxy } from '../../../navigation/foxy-rutas.ts';
import { LlevarAlumno } from './LlevarAlumno';
import { LlevarAulas } from './LlevarAulas';
import { LlevarConsigna } from './LlevarConsigna';
import { LlevarFinal, type Llegada } from './LlevarFinal';
import { empezar, faltaPara, fechaCorta, fechaDe, noVa, partesDe,
  textoDe, temasParecidos, tituloParaAlumnos, type Correccion, type Creacion, type Destino, type Falta, type Llevar } from './llevar-modelo.ts';
import { useLlevarEnvio } from './use-llevar-envio.ts';

type Props = {
  creacion: Creacion; destinoInicial?: Destino; aulas: readonly Classroom[]; aulaInicial?: string | null; temasIniciales?: readonly string[]; pedido?: string;
  transporte: Pick<ClassroomClient, 'call'>; compartir: ReturnType<typeof createFoxyWorkspaceRuntime>['multiShare'];
  pdf: (publicationId: string) => string; onPedir?: () => void; onNavigate: (href: string) => void; onClose: () => void;
};
const chatActual = () => (typeof window === 'undefined' ? null : rutaFoxy(window.location.pathname)?.chat ?? null);

/** Qué viaja al aula y qué queda para quien enseña, según lo que se eligió. */
function viaje(l: Llevar, creacion: Creacion): [string[], string[]] {
  if (l.destino === 'mat') return [[creacion.herramienta === 'MATERIALS' ? 'Los materiales completos, en PDF' : 'El documento completo, en PDF'],
    ['Lo que le pediste a Foxy', 'Las marcas de fuentes']];
  if (creacion.quiz) return [['Las preguntas y sus opciones', 'El objetivo'], ['Cuál es la correcta, hasta que publiques la devolución']];
  if (creacion.herramienta === 'RUBRIC') return [['Los criterios y sus pesos, ya cargados', 'La consigna que escribas'], ['Tus notas para Foxy']];
  if (creacion.herramienta === 'PLAN') return [['Lo que hace el grupo, en consignas', 'El objetivo'], ['Lo que decís y preguntás', 'Los tiempos', 'Las respuestas y la dificultad más probable']];
  if (creacion.herramienta === 'ADAPT') return [['La versión que elijas'], ['El nombre de la versión: tus alumnos no ven «Más guiada»']];
  return [['Las consignas y el objetivo', 'Cómo se corrige'], ['Las respuestas, si las hay', 'Lo que le pediste a Foxy']];
}

function QueLlevas({ l, creacion, cambiar }: { l: Llevar; creacion: Creacion; cambiar: (cambio: Partial<Llevar>) => void }) {
  const no = noVa(creacion), piezas = partesDe(creacion), [va, queda] = viaje(l, creacion);
  const destinos: [Destino, string, string][] = [['act', 'Actividad para entregar', 'La resuelven, la entregan y la corregís'],
    ['mat', 'Material de estudio', 'Queda en la biblioteca para leer y descargar']];
  return <>
    <CampoCaja k="destino" rotulo="Qué va a ser en el aula"><div className="fmr-foxy-ops fmr-foxy-grandes" data-n={2}>{destinos.map(([valor, nombre, desc]) => <OpcionDibujada
      key={valor} tipo="radio" name="ll-destino" campo="destino" valor={valor}
      label={nombre} desc={no[valor] ?? desc} elegida={l.destino === valor} deshabilitada={!!no[valor]} onChange={() => cambiar({ destino: valor })} />)}</div></CampoCaja>
    {l.destino === 'act' && piezas.length > 1 && <CampoCaja k="pieza" rotulo="Qué parte llevás">
      <div className="fmr-foxy-ops" data-n={piezas.length} data-desc="">{piezas.map(pieza => <OpcionDibujada key={pieza.id} tipo="radio" name="ll-pieza" campo="parte"
      valor={pieza.id} label={pieza.nombre} desc={pieza.desc} elegida={l.pieza === pieza.id} onChange={() => cambiar({ pieza: pieza.id })} />)}</div></CampoCaja>}
    <div className="fmr-foxy-viaje">
      <div data-va=""><h3><FoxmindIcon name="school" />Va al aula</h3><ul>{va.map(item => <li key={item}>{item}</li>)}</ul></div>
      <div><h3><FoxmindIcon name="lock" />Queda sólo para vos</h3><ul>{queda.map(item => <li key={item}>{item}</li>)}</ul></div>
    </div>
  </>;
}

/** «Llevar al aula» (design/foxy-herramientas/js/llevar.js): qué llevás, a qué aulas y la consigna, con la vista del alumno siempre al lado. */
export function LlevarAula({ creacion, destinoInicial, aulas, aulaInicial = null, temasIniciales = [], pedido = '', transporte, compartir, pdf, onPedir, onNavigate, onClose }: Props) {
  const propias = aulas.filter(aula => aula.role === 'teacher' && !aula.archived), inicial = propias.some(aula => aula.id === aulaInicial) ? aulaInicial : propias.length === 1 ? propias[0]!.id : null;
  const [l, setL] = useState<Llevar>(() => empezar(creacion, inicial, inicial === aulaInicial ? temasIniciales : [], (foxyToolDetails(pedido).corr?.[0] as Correccion | undefined)
    ?? 'rubrica', destinoInicial));
  const [falta, setFalta] = useState<Falta | null>(null), marco = useRef<HTMLDivElement>(null);
  const { cargadas, errores, cargar, envio, ocupado, asignar, preparar, publicar, olvidar } = useLlevarEnvio({ creacion, transporte, compartir });
  const cargarInicial = useRef(cargar);
  useEffect(() => { if (inicial) void cargarInicial.current(inicial); }, [inicial]);
  const vistas = useRef(new Set<string>());
  useEffect(() => {
    for (const id of Object.keys(cargadas).filter(aula => !vistas.current.has(aula))) {
      vistas.current.add(id);
      setL(actual => {
        const iguales = actual.temas[id]?.length ? [] : temasParecidos(actual, id, cargadas);
        return iguales.length ? { ...actual, temas: { ...actual.temas, [id]: iguales }, abre: actual.abre?.id === id ? null : actual.abre } : actual;
      });
    }
  }, [cargadas]);
  const cambiar = (cambio: Partial<Llevar>) => { setL(actual => ({ ...actual, confirma: false, ...cambio })); setFalta(null); if (envio?.que === 'mat') olvidar(); };
  const enfocar = (campo: string) => requestAnimationFrame(() => {
    const caja = marco.current?.querySelector<HTMLElement>(`[data-campo="${campo}"]`), control = caja?.querySelector<HTMLElement>(campo.startsWith('d-')
      ? 'textarea' : ':is(input, textarea, button):not(:disabled)');
    control?.focus({ preventScroll: true }); (control ?? caja)?.scrollIntoView({ block: 'center' });
  });
  const irA = (parte: number, campo?: string) => {
    const sinTema = parte === 1 && l.destino === 'act' ? l.aulas.find(id => !l.temas[id]?.length) : undefined;
    cambiar({ parte, abre: sinTema ? { id: sinTema, que: 'tema' } : null });
    if (campo) enfocar(campo);
  };
  const nombreDe = (id: string) => propias.find(aula => aula.id === id)?.name ?? 'el aula';
  const act = l.destino === 'act', texto = textoDe(l), aulasTexto = plural(l.aulas.length, 'aula', 'aulas');
  const que = creacion.herramienta ? foxyVentanas[creacion.herramienta].corto : 'Respuesta de Foxy';
  const alternarAula = (id: string) => {
    const si = !l.aulas.includes(id), elegidas = propias.map(aula => aula.id).filter(otra => (otra === id ? si : l.aulas.includes(otra)));
    if (si) void cargar(id);
    cambiar({ aulas: elegidas, mira: si ? id : elegidas[0] ?? '', abre: si && !l.temas[id]?.length ? { id, que: 'tema' } : null, ...(elegidas.length === 1 ? { fecha: fechaDe(l, elegidas[0]!),
      fechas: {} } : {}) });
  };
  const revisar = () => {
    const f = faltaPara(l, creacion, nombreDe);
    if (!f) { if (l.aulas.every(id => cargadas[id])) return true; irA(1); return false; }
    setL(actual => ({ ...actual, parte: f.parte, abre: f.campo.startsWith('tema-') ? { id: f.campo.slice(5), que: 'tema' } : actual.abre })); setFalta(f); enfocar(f.campo);
    return false;
  };
  const material = envio?.que === 'mat' ? envio.filas : null, listas = material?.filter(fila => fila.state === 'READY') ?? [];
  const pedirConfirmacion = () => { if (!revisar()) return; setL(actual => ({ ...actual, confirma: true })); if (!act) void preparar(l); };
  const confirmar = () => { if (act) void asignar(l, true); else if (listas.length) void publicar(material!); };
  const resumenAulas = () => {
    if (!l.aulas.length) return 'Falta elegirlas';
    if (!act) return aulasTexto;
    if (l.aulas.some(id => !l.temas[id]?.length)) return 'Falta un tema';
    const fechas = new Set(l.aulas.map(id => fechaDe(l, id)));
    return `${aulasTexto}, ${fechas.size > 1 ? 'con fechas distintas' : fechaCorta([...fechas][0]!).toLocaleLowerCase('es')}`;
  };
  const partes = [
    { titulo: 'Qué llevás', resumen: act ? partesDe(creacion).find(({ id }) => id === l.pieza)?.nombre ?? 'Actividad' : 'Material de estudio' }, { titulo: act ? 'Aulas y fecha' : 'Aulas',
      resumen: resumenAulas() },
    !act ? { titulo: 'El material', resumen: 'En PDF' } : creacion.quiz ? { titulo: 'El quiz', resumen: plural(creacion.quiz.questions.length, 'pregunta', 'preguntas') }
      : { titulo: 'La consigna', resumen: texto.escrito ? plural(texto.items.length, 'consigna', 'consignas') : 'Falta escribirla' },
  ];

  const publicadas = material?.some(fila => fila.state === 'PUBLISHED' || fila.state === 'ALREADY_PUBLISHED');
  const cierre = envio?.que === 'act' || (material && (ocupado === 'enviando' || publicadas));
  if (cierre && envio) {
    const aulaDe = (id: string) => propias.find(aula => aula.id === id)!;
    const llegadas: Llegada[] = envio.que === 'act' ? envio.filas.map(({ aula, estado, error }) => ({ aula: aulaDe(aula.id), error,
      estado: estado === 'LISTA' ? 'bien' : estado === 'ENVIANDO' ? 'yendo' : estado === 'ESPERA' ? 'espera' : 'mal',
      texto: estado === 'LISTA' ? envio.borrador ? 'Borrador' : `Asignada${aula.fecha ? `, ${fechaCorta(aula.fecha).toLocaleLowerCase('es')}` : ''}`
        : estado === 'BORRADOR' ? 'Quedó como borrador' : estado === 'FALLO' ? 'No se pudo' : 'En camino' }))
      : envio.filas.map(fila => ({ aula: aulaDe(fila.classroomId), error: fila.error, estado: fila.state === 'PUBLISHED' || fila.state === 'ALREADY_PUBLISHED' ? 'bien' : ocupado ? 'yendo' : 'mal',
        texto: fila.state === 'PUBLISHED' ? 'Publicado' : fila.state === 'ALREADY_PUBLISHED' ? 'Ya estaba' : ocupado ? 'En camino' : 'No se pudo' }));
    const ver = () => {
      const fila = envio.filas[0]!, aula = llegadas[0]!.aula.id;
      if ('activityId' in fila) onNavigate(actividadDesdeFoxyHref(aula, fila.activityId!, chatActual()));
      else onNavigate(fila.materialId ? classroomHomeHref({ kind: 'material', classroomId: aula, materialId: fila.materialId }) : aulaHref(aula, 'library'));
    };
    const reintentar = () => {
      if (envio.que === 'act') return void asignar(l, !envio.borrador, envio.filas);
      if (envio.filas.some(fila => fila.state === 'READY')) return void publicar(envio.filas);
      return void preparar(l, envio.filas);
    };
    return <FoxyCapa titulo="Llevar al aula" sub={`${que}: ${tituloParaAlumnos(creacion.titulo)}`} icono="school" tono="lago" clase="fmr-foxy-llevar" bloqueada={!!ocupado} onClose={onClose}>
      <LlevarFinal llegadas={llegadas} enviando={!!ocupado} que={envio.que} borrador={envio.borrador} onReintentar={reintentar} onVer={ver} onClose={onClose} /></FoxyCapa>;
  }

  const verbo = act ? 'Asignar' : 'Publicar', nada = <p>Nada llega a tus alumnos hasta que lo confirmes.</p>, volver = (parte: number) => <Boton onClick={() => irA(parte)}>Volver</Boton>;
  const fallidas = material?.filter(fila => fila.state === 'FAILED') ?? [];
  const pieConfirma = <>
    <p className="fmr-foxy-conf">{!act && ocupado ? <b>Armando el PDF. Tarda unos segundos.</b> : !act && !listas.length ? <b>No pudimos armar el PDF.</b>
      : <><b>Tus alumnos {act ? 'la' : 'lo'} van a ver ahora.</b> {l.aulas.map(nombreDe).join(', ')}.</>}
    {listas[0]?.publicationId && <a className={claseBoton({ tamano: 'ch' })} href={pdf(listas[0].publicationId)} target="_blank" rel="noopener noreferrer"><FoxmindIcon name="eye" />Ver el PDF</a>}</p>
    <Boton disabled={!!ocupado} onClick={() => cambiar({})}>Seguir revisando</Boton>
    {!act && !ocupado && !listas.length ? <Boton variante="primario" onClick={() => void preparar(l, fallidas)}>Reintentar</Boton>
      : <Boton variante="primario" ocupado={!!ocupado} onClick={confirmar}>{`Sí, ${verbo.toLocaleLowerCase('es')}`}</Boton>}
  </>;
  const pie = l.confirma ? pieConfirma : l.parte === 0 ? <>{nada}<Boton onClick={onClose}>Cancelar</Boton><Boton variante="primario" onClick={() => irA(1)}>Seguir</Boton></>
    : l.parte === 1 ? <>{nada}{volver(0)}<Boton variante="primario" onClick={() => irA(2)}>Seguir</Boton></>
      : <>{nada}{volver(1)}{act && <Boton disabled={!texto.escrito} onClick={() => { if (revisar()) void asignar(l, false); }}>Guardar borrador</Boton>}
        <Boton variante="primario" disabled={act && !texto.escrito} onClick={pedirConfirmacion}>{`${verbo} en ${aulasTexto}`}</Boton></>;
  return <FoxyCapa titulo="Llevar al aula" sub={`${que}: ${tituloParaAlumnos(creacion.titulo)}`} icono="school" tono="lago" clase="fmr-foxy-llevar" partes={partes} parte={l.parte}
    onParte={parte => irA(parte)} bloqueada={!!ocupado}
    mesaTitulo="Así lo ven tus alumnos" mesa={<LlevarAlumno l={l} creacion={creacion} aulas={propias} onMirar={id => setL(actual => ({ ...actual, mira: id }))} onIr={irA} />} pie={pie}
      onClose={onClose}>
    <div ref={marco} className="fmr-foxy-vc" data-parte={l.parte} key={l.parte}>
      {fallidas.length > 0 && !ocupado && <Nota tono="error" rol="alert">{`No pudimos preparar ${fallidas.map(fila => fila.classroomName).join(', ')}. ${fallidas[0]!.error ?? ''}`}</Nota>}
      {l.parte === 0 && <QueLlevas l={l} creacion={creacion} cambiar={cambiar} />}
      {l.parte === 1 && <LlevarAulas l={l} cambiar={cambiar} aulas={propias} cargadas={cargadas} errores={errores} onAula={alternarAula} falta={falta} />}
      {l.parte === 2 && <LlevarConsigna l={l} cambiar={cambiar} creacion={creacion} falta={falta} onPedir={onPedir} />}
    </div>
  </FoxyCapa>;
}
