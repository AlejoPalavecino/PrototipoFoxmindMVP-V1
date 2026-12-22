import type { FileState } from '../../../../../../src/core/contracts/materials.ts';
import type { Payload } from '../../../../../../src/core/contracts/classrooms.ts';
import { learningCover } from '../../../../../shared-ui/covers.ts';
import { Boton } from '../../../../../shared-ui/rediseno/index.ts';

const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** El último paso, como `.resumen` de la maqueta: cada decisión en su fila, con la acción para volver a cambiarla. */
export function WizardReview({ payload, file, edit }: { payload: Payload; file: FileState | null; edit: (step: number) => void }) {
  const units = payload.units ?? [], total = units.reduce((sum, unit) => sum + unit.topics.length, 0);
  const editar = (texto: string, etiqueta: string, paso: number) =>
    <Boton tamano="ch" variante="plano" aria-label={etiqueta} onClick={() => edit(paso)}>{texto}</Boton>;
  return <section aria-label="Resumen del aula">
    <dl className="fmr-asist-filas">
      <div>
        <dt>Aula</dt>
        <dd className="fmr-asist-fila-aula">
          <img src={learningCover(payload.coverKey)} alt="" width="52" height="52" />
          <span><strong>{payload.name}</strong><small>{[payload.subject, payload.division, payload.academicYear].filter(Boolean).join(' · ')}</small></span>
        </dd>
        <dd>{editar('Editar', 'Editar datos del aula', 0)}</dd>
      </div>
      <div>
        <dt>Punto de partida</dt>
        <dd><strong>{file?.name ?? 'Tu programa'}</strong>
          <small>{payload.wizardMethod === 'ai' ? 'Foxy propuso el recorrido a partir del programa y vos lo revisaste.' : 'Armaste el recorrido a mano.'}{' '}
            Queda guardado como referencia de tu aula.</small></dd>
        <dd>{editar('Cambiar', 'Cambiar el programa', 1)}</dd>
      </div>
      <div>
        <dt>Recorrido</dt>
        <dd><strong>{cuantos(units.length, 'unidad', 'unidades')} · {cuantos(total, 'tema', 'temas')}</strong>
          <ol>{units.map((unit, index) => <li key={unit.id ?? index}><b>{index + 1}</b>
            <span>{unit.name}<small>{unit.topics.map(topic => topic.name).join(' · ')}</small></span>
            <small>{cuantos(unit.topics.length, 'tema', 'temas')}</small></li>)}</ol></dd>
        <dd>{editar('Editar', 'Editar unidades y temas', 2)}</dd>
      </div>
      <div>
        <dt>Al crearla</dt>
        <dd><strong>Te damos un código para invitar a tu grupo</strong>
          <small>Nadie entra hasta que vos lo compartas. También podés invitar por correo.</small></dd>
      </div>
    </dl>
  </section>;
}
