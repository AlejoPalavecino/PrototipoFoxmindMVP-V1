import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import type { Classroom, Draft } from '../../../../../../src/core/contracts/classrooms.ts';
import { Boton, EstadoVacio, PanelPestana, Pestanas, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import { learningCover } from '../../../../../shared-ui/covers.ts';
import { filterClassroomCards } from './collection-filter.ts';
import { pasoBorrador, resumenColeccion } from './coleccion-rediseno.ts';

type Estado = 'active' | 'pending' | 'archived';
interface Props {
  accountRole: 'teacher' | 'student';
  teach: Classroom[];
  study: Classroom[];
  drafts?: Draft[];
  search: string;
  onSearch: (value: string) => void;
  initialState?: 'active' | 'pending';
  busy?: boolean;
  onCreate: () => void;
  onJoin: () => void;
  onContinue: (id: string) => void;
  onDelete: (draft: Draft) => void;
  onEnter: (id: string) => void;
  /** Las invitaciones pendientes del estudiante, entre la cabecera y las aulas. */
  invitaciones?: ReactNode;
}

const ID = 'mis-aulas';
const clicSimple = (event: MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
const normal = (texto: string) => texto.normalize('NFKC').toLowerCase().trim();
const cuenta = (cantidad: number) => <span className="fmr-coleccion-cuenta">{cantidad}</span>;

/**
 * Mis aulas con el rediseño (corte 5, parte 5b.1). Una sola acción principal en la cabecera: los estados vacíos dicen
 * qué falta sin repetirla. Conserva la búsqueda (AU-13), las archivadas y el borrado de borradores con confirmación.
 */
export function ColeccionAulas({ accountRole, teach, study, drafts = [], search, onSearch, initialState = 'active', busy = false,
  onCreate, onJoin, onContinue, onDelete, onEnter, invitaciones }: Props) {
  const docente = accountRole === 'teacher';
  const todas = filterClassroomCards(teach, study, 'all', '');
  const archivadas = todas.filter(aula => aula.archived).length;
  const pendientes = docente ? drafts.filter(item => !item.publishedClassroomId) : [];
  const [estado, setEstado] = useState<Estado>(docente ? initialState : 'active');
  const pestanas = docente
    ? [{ id: 'active', label: <>Activas {cuenta(todas.length - archivadas)}</> }, { id: 'pending', label: <>Borradores {cuenta(pendientes.length)}</> },
      { id: 'archived', label: <>Archivadas {cuenta(archivadas)}</> }]
    : archivadas ? [{ id: 'active', label: <>Activas {cuenta(todas.length - archivadas)}</> }, { id: 'archived', label: <>Archivadas {cuenta(archivadas)}</> }] : [];
  const actual: Estado = pestanas.some(pestana => pestana.id === estado) ? estado : 'active';
  // Al eliminar un borrador, el foco vuelve a su pestaña en vez de perderse con la fila.
  // Y al salir del asistente, que deja abierta esa misma pestaña, el foco también queda ahí.
  const antes = useRef(pendientes.length), vuelve = useRef(docente && initialState === 'pending');
  useEffect(() => {
    if (vuelve.current && pendientes.length) {
      vuelve.current = false;
      if (document.activeElement === document.body) document.getElementById(`${ID}-tab-pending`)?.focus();
    }
    if (actual === 'pending' && pendientes.length < antes.current) document.getElementById(`${ID}-tab-pending`)?.focus();
    antes.current = pendientes.length;
  }, [pendientes.length, actual]);

  const consulta = normal(search);
  const aulas = filterClassroomCards(teach, study, 'all', search, { state: actual === 'pending' ? 'active' : actual });
  const borradores = pendientes.filter(({ payload: p }) => normal(`${p.name || 'Aula sin nombre'} ${p.subject ?? ''} ${p.division ?? ''}`).includes(consulta));
  const enBorradores = actual === 'pending';
  const visibles = enBorradores ? borradores.length : aulas.length;
  const total = enBorradores ? pendientes.length : todas.length;
  const vacio = consulta ? <EstadoVacio foxy="pensando" titulo="No encontramos esa aula"
    accion={<Boton tamano="ch" onClick={() => onSearch('')}>Limpiar búsqueda</Boton>}>Probá con el nombre, la materia o el grupo.</EstadoVacio>
    : enBorradores ? <EstadoVacio foxy="pizarron" titulo="No tenés aulas a medio crear">
      Si salís del asistente con «Guardar y salir», tu aula queda acá para retomarla en el paso donde la dejaste.</EstadoVacio>
      : actual === 'archived' ? <EstadoVacio foxy="sillon" titulo="No archivaste ninguna aula">
        Cuando termine un ciclo, archivá el aula desde sus ajustes. Queda guardada acá con todo su historial.</EstadoVacio>
        : docente ? <EstadoVacio foxy="pizarron" titulo="Tu primera aula empieza con una idea">
          Creala a partir de tu programa: dale un nombre, prepará el plan e invitá a tu grupo.</EstadoVacio>
          : <EstadoVacio foxy="libros" titulo="Todavía no estás en ningún aula"
            accion={<a className={claseBoton({ tamano: 'ch' })} href="/carpetas-de-estudio">Ir a Mi estudio</a>}>
            Pedile a tu docente el código de 8 caracteres y entrá con el botón de arriba. Mientras tanto podés estudiar por tu cuenta en una carpeta.</EstadoVacio>;

  const contenido = <>
    <h2 className="fmr-coleccion-oculto">{enBorradores ? 'Aulas a medio crear' : actual === 'archived' ? 'Aulas archivadas' : 'Tus aulas'}</h2>
    {visibles ? enBorradores
      ? <ul className="fmr-coleccion-borradores">{borradores.map(item => <FilaBorrador key={item.id} borrador={item} busy={busy} onContinue={onContinue} onDelete={onDelete} />)}</ul>
      : <div className="fmr-coleccion-grilla">{aulas.map(aula => <TarjetaAula key={aula.id} aula={aula} onEnter={onEnter} />)}</div>
      : <div className="fmr-coleccion-vacio">{vacio}</div>}
    <p className="fmr-coleccion-oculto" role="status">Mostrando {visibles} de {total} aulas{enBorradores ? ' pendientes' : ''}</p>
  </>;
  return <section className="fmr-coleccion" aria-labelledby={`${ID}-titulo`}>
    <header className="fmr-coleccion-cabecera">
      <div><h1 id={`${ID}-titulo`}>Mis aulas</h1><p>{resumenColeccion(accountRole, todas)}</p></div>
      <Boton variante="primario" disabled={busy} onClick={docente ? onCreate : onJoin}>
        <FoxmindIcon name={docente ? 'plus' : 'key'} />{docente ? 'Crear aula' : 'Ingresar con un código'}</Boton>
    </header>
    {invitaciones}
    {todas.length || pendientes.length ? <div className="fmr-coleccion-barra">
      {pestanas.length ? <Pestanas id={ID} label="Estado de las aulas" tabs={pestanas} value={actual} onChange={valor => setEstado(valor as Estado)} /> : null}
      <label className="fmr-coleccion-buscar"><span className="fmr-coleccion-oculto">Buscar aula</span><FoxmindIcon name="search" />
        <input type="search" className="fmr-entrada" placeholder="Nombre, materia o grupo" value={search} onChange={event => onSearch(event.target.value)} /></label>
    </div> : null}
    {pestanas.length ? <PanelPestana id={ID} tab={actual} value={actual}>{contenido}</PanelPestana> : contenido}
  </section>;
}

function TarjetaAula({ aula, onEnter }: { aula: Classroom; onEnter: (id: string) => void }) {
  const avance = aula.planProgress;
  const porcentaje = avance?.total ? Math.round(100 * avance.taught / avance.total) : null;
  const docente = aula.role === 'student' && aula.teacher ? ` · Docente: ${aula.teacher}` : '';
  const temas = avance ? avance.total ? `${avance.taught} de ${avance.total} ${avance.total === 1 ? 'tema dado' : 'temas dados'}` : 'Sin temas' : 'Plan no disponible';
  const gente = aula.role === 'student' ? aula.teacher
    : aula.studentCount === undefined ? '' : `${aula.studentCount} ${aula.studentCount === 1 ? 'estudiante' : 'estudiantes'}`;
  return <a className="fmr-aula-t" href={`/aulas/${encodeURIComponent(aula.id)}/plan`} aria-label={`Entrar al aula ${aula.name}${docente}`} aria-describedby={`aula-${aula.id}`}
    onClick={event => { if (!clicSimple(event)) return; event.preventDefault(); onEnter(aula.id); }}>
    <img src={learningCover(aula.coverKey)} alt="" width="640" height="320" />
    <span className="fmr-aula-t-cuerpo" id={`aula-${aula.id}`}>
      <small>{[aula.subject, aula.division].filter(Boolean).join(' · ')}{aula.archived ? ' · Archivada' : ''}</small>
      <h3>{aula.name}</h3>
      <span className="fmr-aula-t-datos"><span>{temas}</span>{gente ? <span>{gente}</span> : null}</span>
      {porcentaje !== null ? <span className="fmr-aula-t-barra" role="progressbar" aria-label={`Avance del plan de ${aula.name}`}
        aria-valuenow={porcentaje} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${porcentaje}%` }} /></span> : null}
    </span>
  </a>;
}

function FilaBorrador({ borrador, busy, onContinue, onDelete }: { borrador: Draft; busy: boolean; onContinue: (id: string) => void; onDelete: (draft: Draft) => void }) {
  const nombre = borrador.payload.name;
  return <li className="fmr-coleccion-borrador">
    <img src={learningCover(borrador.payload.coverKey)} alt="" width="52" height="52" />
    <span className="fmr-coleccion-crece"><strong>{nombre || 'Aula sin nombre'}</strong><small>{pasoBorrador(borrador)}</small></span>
    <Boton tamano="ch" disabled={busy} onClick={() => onContinue(borrador.id)}>Retomar</Boton>
    <Boton tamano="ch" variante="plano" className="fmr-coleccion-icono" disabled={busy} aria-label={`Eliminar borrador ${nombre || 'sin nombre'}`}
      onClick={() => onDelete(borrador)}><FoxmindIcon name="trash" /></Boton>
  </li>;
}
