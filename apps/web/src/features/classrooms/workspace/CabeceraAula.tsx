import type { CSSProperties, RefObject } from 'react';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import { learningCover } from '../../../../../shared-ui/covers.ts';
import { Boton, Menu, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { classroomSections } from './ClassroomNavigation.tsx';
import { cifrasAula, colorAula, colorOscurecido, colorTextura, texturaAula, type Forma } from './cabecera-aula.ts';

/** La carpeta de Mi estudio vinculada al aula; si no existe, `href` lleva a crearla con el plan del aula. */
export type CarpetaDelAula = { href: string; existe: boolean };

function FormaTextura({ forma, color }: { forma: Forma; color: string }) {
  const { tam: t, trazo: w } = forma;
  const trazo = { fill: 'none', stroke: color, strokeWidth: w, strokeLinecap: 'round' as const };
  return <g transform={`translate(${forma.x} ${forma.y}) rotate(${forma.giro})`} opacity={forma.opacidad}>
    {forma.tipo === 0 ? <circle r={t / 2} fill={color} />
      : forma.tipo === 1 ? <circle r={t / 2} fill="none" stroke={color} strokeWidth={w} />
      : forma.tipo === 2 ? <path d={`M${-t / 2} 0H${t / 2}M0 ${-t / 2}V${t / 2}`} {...trazo} />
      : forma.tipo === 3 ? <path d={`M0 ${-t / 2}L${t / 2} ${t / 2.4}H${-t / 2}Z`} fill={color} />
      : <path d={`M${-t} 0q${t / 2} ${-t} ${t} 0t${t} 0`} {...trazo} />}
  </g>;
}

/**
 * Cabecera del aula con el rediseño (parte 5c.1): color de la portada (AU-2), textura propia del aula, cifras y la acción
 * principal. Las cifras se leen, no navegan: las pestañas están debajo.
 */
export function CabeceraAula({ room, pendingCount, carpeta, onExit, onInvite, onLeave }: {
  room: Detail; pendingCount?: number; onExit: () => void; onInvite: () => void;
  /** Estudiante: su carpeta de estudio de esta aula, o cómo crearla. */
  carpeta?: CarpetaDelAula;
  /** «Salir del aula», en el menú del estudiante (AU-6). */
  onLeave?: () => void;
}) {
  const teacher = room.role === 'teacher', { fondo, texto, oscuro } = colorAula(room.coverKey);
  // El degradado termina en el mismo oscurecido que miden las pruebas de contraste.
  const estilo: CSSProperties = { background: `linear-gradient(100deg, ${fondo} 45%, ${colorOscurecido(fondo)})`, color: texto };
  return <>
    <Boton tamano="ch" className="fmr-aula-volver" onClick={onExit}><FoxmindIcon name="arrow-left" />Volver a Mis aulas</Boton>
    <header className="fmr-aula-cab" style={estilo} data-classroom-role={room.role}>
      <svg className="fmr-aula-fx" viewBox="0 0 1000 240" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">
        {texturaAula(room.id, !oscuro).map((forma, indice) => <FormaTextura key={indice} forma={forma} color={colorTextura(!oscuro)} />)}
      </svg>
      <div className="fmr-aula-cab-txt">
        <p className="fmr-aula-mat">{[room.subject, room.division, room.academicYear].filter(Boolean).join(' · ')}
          {room.archived ? <span className="fmr-aula-archivada">Archivada</span> : null}</p>
        <h1>{room.name}</h1>
        <ul className="fmr-aula-datos" aria-label="Resumen del aula">
          {cifrasAula(room, pendingCount).map(cifra => <li key={cifra.texto}><b>{cifra.valor}</b>{cifra.texto}</li>)}
        </ul>
      </div>
      <div className="fmr-aula-lado">
        <img className="fmr-aula-foto" src={learningCover(room.coverKey)} alt="" width={640} height={427} />
        {teacher
          ? <Boton tamano="ch" aria-label="Invitar estudiantes" disabled={room.archived} onClick={onInvite}><FoxmindIcon name="users" />Invitar</Boton>
          : <div className="fmr-aula-acciones">
            {carpeta ? <a className={claseBoton({ tamano: 'ch' })} href={carpeta.href}><FoxmindIcon name="folder" />{carpeta.existe ? 'Mi carpeta de estudio' : 'Estudiar esta aula'}</a> : null}
            {onLeave ? <Menu label="Más acciones del aula" items={[{ id: 'salir', label: 'Salir del aula', peligro: true, onSelect: onLeave }]}>
              <FoxmindIcon name="more" /></Menu> : null}
          </div>}
      </div>
    </header>
  </>;
}

/** Pestañas del aula: las mismas de hoy (AU-6), como botones con `aria-current`; la dirección la lleva el aula. */
export function PestanasAula({ teacher, selected, onSelect, tabsRef }: {
  teacher: boolean; selected: string; onSelect: (key: string) => void; tabsRef: RefObject<HTMLElement | null>;
}) {
  return <nav ref={tabsRef} className="fmr-aula-pestanas" aria-label="Secciones del aula">
    {classroomSections(teacher).map(item => <button key={item.key} type="button" data-section={item.key}
      aria-current={selected === item.key ? 'page' : undefined} onClick={() => onSelect(item.key)}>
      <FoxmindIcon name={item.icon} /><span>{item.label}</span>
    </button>)}
  </nav>;
}
