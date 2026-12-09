'use client';
import type { ReactNode, RefObject } from 'react';
import { initials } from '../../../../../shared-ui/academic-cover.tsx';
import { Boton, EstadoCarga, EstadoVacio } from '../../../../../shared-ui/rediseno/index.ts';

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
 * Sólo para el docente; Compañeros del estudiante sigue aparte.
 */
export function EstudiantesRediseno({ aula, filas, cargando, error, onReintentar, onInvitar, onFicha, extra, contenedor }: {
  /** Donde el aula busca la primera ficha para mostrarla al entrar con la página desplazada. */
  contenedor?: RefObject<HTMLDivElement | null>;
  aula: string; filas: FilaEstudiante[]; cargando: boolean; error?: string; onReintentar: () => void;
  onInvitar?: () => void; onFicha: (studentId: string) => void; extra?: ReactNode;
}) {
  const cantidad = `${filas.length} ${filas.length === 1 ? 'estudiante' : 'estudiantes'}`;
  return <section className="fmr-est" aria-label="Estudiantes del aula">
    <div className="fmr-est-herr">
      <p className="fmr-est-sub">{cargando ? 'Estamos buscando a tu grupo' : `${cantidad} en ${aula}`}</p>
      {onInvitar ? <Boton variante="primario" onClick={onInvitar}>Invitar estudiantes</Boton> : null}
    </div>
    {error ? <p className="fmr-aula-aviso" data-tipo="error" role="alert">{error} <Boton tamano="ch" onClick={onReintentar}>Reintentar</Boton></p> : null}
    {cargando ? <EstadoCarga texto="Estamos buscando a tu grupo" />
      : !filas.length ? <EstadoVacio foxy="celu" titulo="Todavía no hay estudiantes en el aula">
        Compartí el código del aula o invitá a tu grupo por correo.</EstadoVacio>
      : <div className="fmr-est-tarjeta" ref={contenedor}><table className="fmr-est-tabla">
        <thead><tr><th scope="col">Estudiante</th><th scope="col">Acompañamiento</th><th scope="col" className="fmr-est-der">Promedio</th>
          <th scope="col">Entregas a término</th><th scope="col"><span className="fmr-solo-lector">Abrir</span></th></tr></thead>
        <tbody>{filas.map(fila => <tr key={fila.studentId}>
          <th scope="row"><span className="fmr-est-persona"><span className="fmr-est-av" aria-hidden="true">{initials(fila.nombre, fila.apellido)}</span>
            <strong>{fila.nombre} {fila.apellido}</strong></span></th>
          <td>{fila.acompanamiento ?? <span className="fmr-est-tenue">—</span>}</td>
          <td className="fmr-est-der"><strong>{fila.promedio === null ? '—' : nota(fila.promedio)}</strong></td>
          <td>{fila.entregas ? <span className="fmr-est-entregas">
            <meter min={0} max={fila.entregas.esperadas} value={fila.entregas.aTermino}
              aria-label={`${fila.entregas.aTermino} de ${fila.entregas.esperadas} entregas a término`} />
            {fila.entregas.aTermino} de {fila.entregas.esperadas}</span> : <span className="fmr-est-tenue">Sin plazos cerrados</span>}</td>
          <td className="fmr-est-der"><Boton tamano="ch" variante="plano" data-open-summary
            aria-label={`Ver ficha de ${fila.nombre} ${fila.apellido}`} onClick={() => onFicha(fila.studentId)}>Ver ficha</Boton></td>
        </tr>)}</tbody>
      </table></div>}
    {extra}
  </section>;
}
