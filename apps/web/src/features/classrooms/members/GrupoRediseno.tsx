'use client';
import type { Member } from '../../../../../../src/core/contracts/classrooms.ts';
import { Avatar } from '../../../../../shared-ui/rediseno/index.ts';
import { Boton, EstadoCarga, EstadoError, EstadoVacio } from '../../../../../shared-ui/rediseno/index.ts';

const fecha = (valor: string) => new Date(valor).toLocaleDateString('es-AR');
const cantidad = (n: number) => `${n} ${n === 1 ? 'estudiante' : 'estudiantes'}`;

/**
 * Compañeros del estudiante e Historial del docente con el rediseño (parte 5j). Se conservan por AU-6 aunque la maqueta
 * no los dibuja: misma información y mismas acciones que la versión anterior, fuera de la isla del tema anterior.
 */
export function GrupoRediseno({ modo, aula, personas, estado, error, onReintentar, onRegistros, ocupado }: {
  modo: 'companeros' | 'historial'; aula: string; personas: Member[];
  estado: string; error?: string; onReintentar: () => void;
  /** Sólo en Historial: abre los registros que se conservan de quien dejó el aula. */
  onRegistros?: (persona: Member) => void; ocupado?: boolean;
}) {
  const historial = modo === 'historial';
  const etiqueta = historial ? 'Historial de inscripciones' : 'Integrantes del aula';
  if (estado === 'error') return <section className="fmr-grupo" aria-label={etiqueta}>
    <EstadoError titulo={historial ? 'No pudimos cargar el historial' : 'No pudimos cargar tu grupo'} onReintentar={onReintentar}>{error}</EstadoError>
  </section>;
  if (estado !== 'ready') return <section className="fmr-grupo" aria-label={etiqueta}>
    <EstadoCarga texto={historial ? 'Estamos buscando los movimientos del aula' : 'Estamos buscando a tu grupo'} />
  </section>;
  return <section className="fmr-grupo" aria-label={etiqueta}>
    <h2 className="fmr-solo-lector">{etiqueta}</h2>
    <p className="fmr-grupo-sub">{historial
      ? 'Estudiantes que dejaron el aula. Sus registros académicos se conservan.'
      : `${cantidad(personas.length)} en ${aula}.`}</p>
    {!personas.length ? (historial
      ? <EstadoVacio foxy="libros" titulo="Cada recorrido deja una historia">
        Acá vas a encontrar a quienes hayan dejado el aula. Sus trabajos y devoluciones se conservan.</EstadoVacio>
      : <EstadoVacio foxy="celu" titulo="Todavía no hay estudiantes en el aula" />)
      : <ul className="fmr-grupo-lista" aria-label={historial ? 'Inscripciones anteriores' : 'Compañeros del aula'}>
        {personas.map((persona, indice) => <li key={persona.enrollmentId ?? indice} className="fmr-grupo-fila">
          <Avatar nombres={[persona.firstName, persona.lastName]} />
          <span className="fmr-grupo-persona">
            <strong>{persona.firstName} {persona.lastName}</strong>
            {!historial && persona.isSelf === true ? <small className="fmr-grupo-vos">Vos</small> : null}
            {historial ? persona.periods?.map((periodo, i) => <small key={i} className="fmr-grupo-periodo">
              Ingreso: {fecha(periodo.joinedAt)} — {periodo.endedAt
                ? `${fecha(periodo.endedAt)} · ${periodo.endReason === 'LEFT' ? 'Salida voluntaria' : 'Removido por docente'}`
                : 'Actualmente inscripto'}
            </small>) : null}
          </span>
          {historial && onRegistros && persona.studentId ? <Boton tamano="ch" variante="plano" disabled={ocupado} data-open-summary
            aria-label={`Ver registros de ${persona.firstName} ${persona.lastName}`} onClick={() => onRegistros(persona)}>Ver registros</Boton> : null}
        </li>)}
      </ul>}
  </section>;
}
