'use client';
import type { ReactNode, RefObject } from 'react';
import { formatAccessCode } from '../../../../../../src/core/domain/classrooms/access-code.ts';
import { Avatar, Boton, EstadoCarga, EstadoVacio, Nota, TiraEntregas } from '../../../../../shared-ui/rediseno/index.ts';
import { CodigoAula } from './CodigoAula.tsx';

/** Una fila de la tabla: el plantel con su acompañamiento y su progreso publicado. */
export interface FilaEstudiante {
  studentId: string; nombre: string; apellido: string;
  /** El semáforo de acompañamiento, cuando el aula lo calcula (aula activa). */
  acompanamiento?: ReactNode;
  /** Promedio publicado exacto; nulo sin notas publicadas. */
  promedio: string | null;
  /** Entregas obligatorias con plazo cumplido sobre las que ya cerraron; nulo sin plazos vencidos. */
  entregas: { aTermino: number; esperadas: number } | null;
}

const nota = (valor: string) => Number(valor).toLocaleString('es-AR', { maximumFractionDigits: 2 });

/**
 * Estudiantes del aula con el rediseño (parte 5f.3): une plantel y progreso en una tabla, y cada fila abre la ficha.
 * Sólo para el docente; Compañeros del estudiante sigue aparte. El contrato trae cuántas entregas llegaron a término, no
 * cuáles: la tira junta las que sí a la izquierda y no dice a qué actividad corresponde cada una.
 */
export function EstudiantesRediseno({ aula, filas, cargando, error, onReintentar, onInvitar, onFicha, codigo, extra, contenedor }: {
  /** Donde el aula busca la primera ficha para mostrarla al entrar con la página desplazada. */
  contenedor?: RefObject<HTMLDivElement | null>;
  aula: string; filas: FilaEstudiante[]; cargando: boolean; error?: string; onReintentar: () => void;
  onInvitar?: () => void; onFicha: (studentId: string) => void;
  /** Código de acceso vigente, para copiarlo sin ir a Ajustes. */
  codigo?: string | null; extra?: ReactNode;
}) {
  const cantidad = `${filas.length} ${filas.length === 1 ? 'estudiante' : 'estudiantes'}`;
  return <section className="fmr-est" aria-label="Estudiantes del aula">
    <h2 className="fmr-solo-lector">Estudiantes</h2>
    <div className="fmr-est-herr">
      <p className="fmr-est-sub">{cargando ? 'Estamos buscando a tu grupo' : `${cantidad} en ${aula}`}</p>
      {codigo ? <CodigoAula codigo={codigo} chico /> : null}
    </div>
    {error ? <Nota tono="error">{error} <Boton tamano="ch" onClick={onReintentar}>Reintentar</Boton></Nota> : null}
    {cargando ? <EstadoCarga texto="Estamos buscando a tu grupo" />
      : !filas.length ? <div className="fmr-est-vacio"><EstadoVacio foxy="puf" titulo="Todavía no entró nadie"
        accion={onInvitar ? <Boton variante="primario" onClick={onInvitar}>Invitar a tu grupo</Boton> : undefined}>
        {!onInvitar ? 'En un aula archivada no se suman estudiantes.' : codigo ? `Compartí el código ${formatAccessCode(codigo)} o invitá por correo.`
          : 'Compartí el código del aula o invitá por correo.'}</EstadoVacio></div>
      : <div className="fmr-est-tarjeta" ref={contenedor}><table className="fmr-est-tabla">
        <caption className="fmr-solo-lector">Estudiantes del aula</caption>
        <thead><tr><th scope="col">Estudiante</th><th scope="col">Acompañamiento</th><th scope="col" className="fmr-est-der">Promedio</th>
          <th scope="col">Entregas a término</th><th scope="col"><span className="fmr-solo-lector">Abrir</span></th></tr></thead>
        <tbody>{filas.map(fila => <tr key={fila.studentId}>
          <th scope="row"><span className="fmr-est-persona"><Avatar tamano="ch" nombres={[fila.nombre, fila.apellido]} />
            <strong>{fila.nombre} {fila.apellido}</strong></span></th>
          <td>{fila.acompanamiento ?? <span className="fmr-est-tenue">—</span>}</td>
          <td className="fmr-est-der"><strong>{fila.promedio === null ? '—' : nota(fila.promedio)}</strong></td>
          <td>{fila.entregas ? <span className="fmr-est-entregas" style={{ width: Math.min(fila.entregas.esperadas, 12) * 26 }}
            title={`${fila.entregas.aTermino} de ${fila.entregas.esperadas} a término`}>
            <TiraEntregas hechas={fila.entregas.aTermino} total={fila.entregas.esperadas}
              etiqueta={`${fila.entregas.aTermino} de ${fila.entregas.esperadas} entregas a término`} /></span> : <span className="fmr-est-tenue">Sin plazos cerrados</span>}</td>
          <td className="fmr-est-der"><Boton tamano="ch" variante="plano" data-open-summary
            aria-label={`Ver ficha de ${fila.nombre} ${fila.apellido}`} onClick={() => onFicha(fila.studentId)}>Ver ficha</Boton></td>
        </tr>)}</tbody>
      </table></div>}
    {extra}
  </section>;
}
