import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Boton, Dialogo, EstadoVacio, useAvisosSiHay } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { learningCover } from '../../../../../shared-ui/covers';
import type { StudyCollection, StudyFolderSummary } from '../model/study-contracts.ts';
import { studyDraftOperations } from './study-folder-persistence.ts';
import { aulasSinCarpeta, avanceCarpeta, cuandoFue, pasoCarpeta, seccionesColeccion, temasDelPlan } from './coleccion-estudio.ts';
import { VistaPlanAula } from './vista-plan-aula';
import { olvidarAnalisis, useAnalisisEnCurso, type EstadoAnalisis } from './analisis-en-curso.ts';

type Aula = StudyCollection['classrooms'][number];
const api = studyDraftOperations;

/**
 * Mi estudio con el rediseño (corte 11, parte 11d): secciones en vez de pestañas. Conserva buscar y las carpetas
 * archivadas (ES-7); «Estudiar esta aula» abre la vista previa de sólo lectura del plan (ES-11).
 */
export function StudyCollectionView({ catalog, onCreate, onEnter, onStudyClassroom, ahora }: {
  catalog: StudyCollection;
  onCreate: () => void;
  onEnter: (id: string) => void;
  /** Confirmó la vista previa de un aula: abre el asistente con esa aula elegida. */
  onStudyClassroom?: (classroomId: string) => void;
  /** Para las pruebas: el «hoy» de «Ayer» y «Hace N días». */
  ahora?: Date;
}) {
  const [busqueda, setBusqueda] = useState(''), [quitados, setQuitados] = useState<string[]>([]);
  const [borrar, setBorrar] = useState<StudyFolderSummary>(), [ocupado, setOcupado] = useState(false), [error, setError] = useState('');
  const [vista, setVista] = useState<Aula>();
  const analisis = useAnalisisEnCurso();
  const avisar = useAvisosSiHay();
  const pendientes = useRef(new Map<string, StudyFolderSummary>());
  // 11m: un descarte que el aviso todavía podía deshacer se confirma al salir de Mi estudio.
  useEffect(() => () => { for (const carpeta of pendientes.current.values()) void api.remove(carpeta.id, carpeta.revision).catch(() => undefined); }, []);
  /** 11m (anexo E §5.3): el borrador sale de la lista con «Deshacer»; el DELETE se envía recién cuando el aviso se cierra. */
  function descartar(carpeta: StudyFolderSummary) {
    if (!avisar) { setError(''); setBorrar(carpeta); return; }
    const nombre = carpeta.name || 'Carpeta sin nombre';
    pendientes.current.set(carpeta.id, carpeta);
    setQuitados(valores => [...valores, carpeta.id]);
    const volver = () => { pendientes.current.delete(carpeta.id); setQuitados(valores => valores.filter(id => id !== carpeta.id)); };
    avisar({ tipo: 'info', titulo: `Descartamos «${nombre}»`, accion: { label: 'Deshacer', fn: volver },
      alCerrar: () => {
        if (!pendientes.current.delete(carpeta.id)) return;
        api.remove(carpeta.id, carpeta.revision).catch(() => {
          setQuitados(valores => valores.filter(id => id !== carpeta.id));
          avisar({ tipo: 'error', titulo: 'No pudimos descartar el borrador', texto: `«${nombre}» sigue en tus carpetas a medio crear.` });
        });
      } });
  }
  const items = catalog.items.filter(item => !quitados.includes(item.id));
  const buscando = Boolean(busqueda.trim());
  const { activas, borradores, archivadas } = seccionesColeccion(items, busqueda);
  const aulas = buscando ? [] : aulasSinCarpeta({ ...catalog, items });
  const hay = items.some(item => item.status !== 'DELETED');
  const sinResultados = buscando && !activas.length && !borradores.length && !archivadas.length;
  async function eliminar(carpeta: StudyFolderSummary) {
    setOcupado(true); setError('');
    try {
      await api.remove(carpeta.id, carpeta.revision);
      setQuitados(valores => [...valores, carpeta.id]);
      setBorrar(undefined);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'No pudimos eliminar el borrador.');
    } finally { setOcupado(false); }
  }
  return <section className="fmr-estudio" aria-labelledby="mi-estudio-titulo">
    <header className="fmr-coleccion-cabecera">
      <div><h1 id="mi-estudio-titulo">Mi estudio</h1><p>Tus carpetas son privadas. Vos decidís si compartís el avance con tu docente.</p></div>
      <Boton variante="primario" onClick={onCreate}><FoxmindIcon name="plus" />Crear carpeta</Boton>
    </header>
    {hay ? <label className="fmr-coleccion-buscar"><span className="fmr-coleccion-oculto">Buscar carpeta</span><FoxmindIcon name="search" />
      <input type="search" className="fmr-entrada" placeholder="Nombre o materia" value={busqueda} onChange={event => setBusqueda(event.target.value)} /></label> : null}
    <h2 className="fmr-coleccion-oculto">Tus carpetas</h2>
    {sinResultados ? <div className="fmr-coleccion-vacio"><EstadoVacio foxy="pensando" titulo="No encontramos esa carpeta"
      accion={<Boton tamano="ch" onClick={() => setBusqueda('')}>Limpiar búsqueda</Boton>}>Probá con el nombre o la materia.</EstadoVacio></div> : null}
    {!hay ? <div className="fmr-coleccion-vacio"><EstadoVacio foxy="libros" titulo="Todavía no tenés carpetas">
      Creá una carpeta desde un aula, tu programa o a mano para ordenar tus temas y practicar con Foxy.</EstadoVacio></div> : null}
    {activas.length || !buscando ? <div className="fmr-coleccion-grilla">
      {activas.map(carpeta => <TarjetaCarpeta key={carpeta.id} carpeta={carpeta} ahora={ahora} onEnter={onEnter} />)}
      {buscando ? null : <button type="button" className="fmr-estudio-nueva" onClick={onCreate}>
        <span aria-hidden="true"><FoxmindIcon name="plus" /></span><strong>Crear carpeta</strong><small>Desde un aula, un programa o a mano</small></button>}
    </div> : null}
    {borradores.length ? <Seccion titulo="Carpetas a medio crear">
      <ul className="fmr-coleccion-borradores">{borradores.map(carpeta => <li key={carpeta.id} className="fmr-coleccion-borrador">
        <img src={learningCover(carpeta.bannerKey)} alt="" width="52" height="52" />
        <span className="fmr-coleccion-crece"><strong>{carpeta.name || 'Carpeta sin nombre'}</strong>
          <small>{pasoCarpeta(carpeta, ahora)}</small><EstadoAnalisisBorrador estado={analisis.get(carpeta.id)} /></span>
        <Boton tamano="ch" variante={analisis.get(carpeta.id) === 'listo' ? 'primario' : undefined} disabled={analisis.get(carpeta.id) === 'analizando'}
          onClick={() => { olvidarAnalisis(carpeta.id); onEnter(carpeta.id); }}>Retomar</Boton>
        <Boton tamano="ch" variante="plano" className="fmr-coleccion-icono" aria-label={`Eliminar borrador ${carpeta.name || 'sin nombre'}`}
          onClick={() => descartar(carpeta)}><FoxmindIcon name="trash" /></Boton>
      </li>)}</ul>
    </Seccion> : null}
    {aulas.length ? <Seccion titulo="Aulas que todavía no estudiás acá">
      <ul className="fmr-coleccion-borradores">{aulas.map(aula => <li key={aula.id} className="fmr-coleccion-borrador">
        <img src={learningCover(aula.bannerKey ?? 'general')} alt="" width="52" height="52" />
        <span className="fmr-coleccion-crece"><strong>{aula.name}</strong><small>{[aula.subject, temasDelPlan(aula.topicCount)].filter(Boolean).join(' · ')}</small></span>
        <Boton tamano="ch" onClick={() => setVista(aula)}><FoxmindIcon name="folder" />Estudiar esta aula</Boton>
      </li>)}</ul>
    </Seccion> : null}
    {archivadas.length ? <details className="fmr-estudio-archivadas" open={buscando || undefined}>
      <summary>Carpetas archivadas <span className="fmr-coleccion-cuenta">{archivadas.length}</span></summary>
      <div className="fmr-coleccion-grilla">
        {archivadas.map(carpeta => <TarjetaCarpeta key={carpeta.id} carpeta={carpeta} ahora={ahora} onEnter={onEnter} />)}</div>
    </details> : null}
    {vista ? <VistaPlanAula aula={vista} onClose={() => setVista(undefined)}
      onConfirm={id => { setVista(undefined); onStudyClassroom?.(id); }} /> : null}
    {borrar ? <Dialogo titulo="¿Eliminar este borrador?" onClose={() => { if (!ocupado) setBorrar(undefined); }}
      pie={<>
        <Boton variante="plano" disabled={ocupado} onClick={() => setBorrar(undefined)}>Cancelar</Boton>
        <Boton variante="primario" className="fmr-btn-peligro" ocupado={ocupado} onClick={() => void eliminar(borrar)}>Eliminar borrador</Boton>
      </>}>
      <p>Vas a eliminar «{borrar.name || 'Carpeta sin nombre'}». Se pierden los datos y el plan guardados en el borrador.</p>
      {error ? <p className="fmr-invitacion-error" role="alert">{error}</p> : null}
    </Dialogo> : null}
  </section>;
}

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return <section className="fmr-estudio-seccion" aria-label={titulo}><h2>{titulo}</h2>{children}</section>;
}

/** Tarjeta de carpeta: portada, materia, nombre, temas practicados, si se comparte y la última actividad. Toda la tarjeta abre la carpeta. */
function TarjetaCarpeta({ carpeta, ahora, onEnter }: { carpeta: StudyFolderSummary; ahora?: Date; onEnter: (id: string) => void }) {
  const avance = avanceCarpeta(carpeta.progress), cuando = cuandoFue(carpeta.updatedAt, ahora);
  const compartida = Boolean(carpeta.progressShared), archivada = carpeta.status === 'ARCHIVED';
  const materia = [carpeta.subject, carpeta.linkedClassroomId ? 'de tu aula' : ''].filter(Boolean).join(' · ');
  return <button type="button" className="fmr-aula-t fmr-estudio-carpeta" onClick={() => onEnter(carpeta.id)}
    aria-label={`Abrir ${carpeta.name}${archivada ? ' (archivada)' : ''}`}>
    <img src={learningCover(carpeta.bannerKey)} alt="" width="640" height="320" />
    <span className="fmr-aula-t-cuerpo">
      {materia ? <small>{materia}</small> : null}
      <h3>{carpeta.name}</h3>
      {avance ? <>
        <span className="fmr-aula-t-barra" role="progressbar" aria-label="Temas practicados" aria-valuenow={avance.porcentaje} aria-valuemin={0} aria-valuemax={100}>
          <i style={{ width: `${avance.porcentaje}%` }} /></span>
        <span className="fmr-estudio-avance">{avance.texto}</span>
      </> : null}
      <span className="fmr-aula-t-datos">
        <span className="fmr-estudio-etq" data-compartida={compartida || undefined}>
          <FoxmindIcon name={compartida ? 'users' : 'lock'} />{archivada ? 'Archivada' : compartida ? 'Compartida con tu docente' : 'Sólo vos'}</span>
        {cuando ? <span>{cuando}</span> : null}
      </span>
    </span>
  </button>;
}

/** 11e.2: el análisis de Foxy que sigue en segundo plano, en el renglón de su borrador. */
function EstadoAnalisisBorrador({ estado }: { estado?: EstadoAnalisis }) {
  if (!estado) return null;
  return <small className="fmr-estudio-analisis" data-estado={estado} role="status">
    {estado === 'analizando' ? <><span className="fmr-asist-giro" aria-hidden="true" />Foxy está organizando tu programa…</>
      : estado === 'listo' ? 'Tu recorrido está listo para revisar.' : 'No pudimos organizar el programa. Retomá para intentarlo de nuevo.'}
  </small>;
}
