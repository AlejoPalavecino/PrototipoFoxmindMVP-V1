import type { ReactNode } from 'react';
import type { AttemptHistoryRow } from '../../../../../../src/core/contracts/participation.ts';
import { Avatar } from '../../../../../shared-ui/rediseno/index.ts';
import { diaHora } from './fechas-actividad.ts';

/** Semáforo de las entregas: con devolución publicada, por corregir y sin entregar. */
export function Semaforo({ publicadas, entregadas, esperadas }: { publicadas: number; entregadas: number; esperadas: number }) {
  const porCorregir = entregadas - publicadas, faltan = Math.max(esperadas - entregadas, 0);
  const tramos = [['ok', publicadas], ['aviso', porCorregir], [undefined, faltan]] as const;
  return <div className="fmr-act-tarjeta fmr-act-semaforo">
    <div className="fmr-act-barra" role="img" aria-label={`${publicadas} con devolución publicada, ${porCorregir} por corregir, ${faltan} sin entregar`}>
      {tramos.map(([tono, cantidad]) => cantidad ? <i key={tono ?? 'faltan'} data-tono={tono} style={{ flexGrow: cantidad }} /> : null)}
    </div>
    <ul>
      <li><i data-tono="ok" /><b>{publicadas}</b> con devolución publicada</li>
      <li><i data-tono="aviso" /><b>{porCorregir}</b> {porCorregir === 1 ? 'espera' : 'esperan'} corrección</li>
      <li><i /><b>{faltan}</b> todavía no {faltan === 1 ? 'entregó' : 'entregaron'}</li>
    </ul>
  </div>;
}

type FilaEntrega = { attempt: AttemptHistoryRow; estado: string; tono?: 'ok' | 'info' | 'aviso'; reentrega?: boolean; acciones: ReactNode };

/**
 * Las entregas en una tabla de renglones, como la maqueta: quién, cuándo, en qué estado y qué hacer. El docente ve al final
 * a quienes todavía no entregaron; el estudiante, sus intentos. Se llama como función: no guarda estado.
 */
export function tablaEntregas({ teacher, conIntento, zone, filas, pendientes = [] }: {
  teacher: boolean; /** Dice el número de intento bajo el nombre. */ conIntento: boolean; zone: string;
  filas: FilaEntrega[]; pendientes?: readonly { studentId: string; firstName: string; lastName: string }[];
}) {
  return <table className="fmr-h-history-list fmr-act-tabla">
    <caption className="fmr-solo-lector">{teacher ? 'Entregas de la actividad' : 'Tus intentos'}</caption>
    <thead><tr><th scope="col">{teacher ? 'Estudiante' : 'Intento'}</th><th scope="col">Entrega</th><th scope="col">Estado</th>
      <th scope="col"><span className="fmr-solo-lector">Acciones</span></th></tr></thead>
    <tbody>
      {filas.map(({ attempt, estado, tono, reentrega, acciones }) => <tr key={attempt.id}>
        <th scope="row">{teacher
          ? <span className="fmr-act-quien"><Avatar tamano="ch" nombres={[attempt.firstName, attempt.lastName]} /><span>{attempt.firstName} {attempt.lastName}
            {conIntento || attempt.number > 1 ? <small>Intento {attempt.number}</small> : null}
            {attempt.currentMember ? null : <small>Estudiante anterior</small>}</span></span>
          : `Intento ${attempt.number}`}</th>
        <td>{attempt.submittedAt ? <time dateTime={attempt.submittedAt} title={zone}>{diaHora(attempt.submittedAt, zone)}</time> : <span className="fmr-act-tenue">Sin entregar</span>}
          {attempt.submittedLate ? <span className="fmr-act-etq" data-tono="aviso">Tardía</span> : null}</td>
        <td><span className="fmr-act-etq" data-tono={tono}><i />{estado}</span>
          {reentrega ? <span className="fmr-act-etq">Reentrega pendiente</span> : null}</td>
        <td><span className="fmr-act-fila-acciones">{acciones}</span></td>
      </tr>)}
      {pendientes.map(persona => <tr key={persona.studentId}>
        <th scope="row"><span className="fmr-act-quien"><Avatar tamano="ch" nombres={[persona.firstName, persona.lastName]} /><span>{persona.firstName} {persona.lastName}</span></span></th>
        <td><span className="fmr-act-tenue">Sin entregar</span></td>
        <td><span className="fmr-act-etq">Pendiente</span></td><td />
      </tr>)}
    </tbody>
  </table>;
}
