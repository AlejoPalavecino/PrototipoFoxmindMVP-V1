'use client';
import type { ActivityType, GradingMode } from '../../../../../../src/core/contracts/activities.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { TildeOpcion } from '../../../../../shared-ui/rediseno/index.ts';
import styles from './ActivityAuthoring.module.css';

/** «Cómo se corrige» (AT-12): con rúbrica, con nota o sin nota. */
export const gradingModeLabels: Record<GradingMode, string> = {
  RUBRIC: 'Con rúbrica',
  GRADE: 'Con nota y comentario',
  UNGRADED: 'Sin nota',
};

function description(mode: GradingMode, type: ActivityType) {
  if (mode === 'RUBRIC') return 'Criterios con peso. La nota sale de los niveles que marques.';
  if (mode === 'UNGRADED') return 'Registrás quién entregó y dejás una devolución escrita.';
  return type === 'ASSIGNMENT' ? 'Ponés la nota y escribís una devolución.' : 'La nota sale de los puntos de cada pregunta.';
}

export function GradingModeChoice({ value, type, update, disabled, locked, rubricLocked }: {
  value: GradingMode;
  type: ActivityType;
  update: (mode: GradingMode) => void;
  disabled?: boolean;
  /** Ya llegó una entrega: el modo quedó fijo. */
  locked?: boolean;
  /** El contenido está bloqueado y no hay rúbrica: no se puede pasar a con rúbrica. */
  rubricLocked?: boolean;
}) {
  return (
    <fieldset className={`${styles.typeCard} grading-mode-choice`} disabled={disabled || locked}>
      <legend>Cómo se corrige</legend>
      <p>
        {locked
          ? 'Ya llegó una entrega: la forma de corregir quedó fija.'
          : 'Se puede cambiar hasta que llegue la primera entrega.'}
      </p>
      <div className="fmr-tarjetas"><div>
        {(['RUBRIC', 'GRADE', 'UNGRADED'] as const).map(mode => (
          <label className="fmr-opcion" key={mode}>
            <input
              type="radio"
              name="grading-mode"
              value={mode}
              checked={value === mode}
              disabled={mode === 'RUBRIC' && rubricLocked && value !== 'RUBRIC'}
              onChange={() => update(mode)}
            />
            <span className="fmr-opcion-ic" aria-hidden="true">
              <FoxmindIcon name={mode === 'RUBRIC' ? 'list-checks' : mode === 'GRADE' ? 'edit' : 'check'} />
            </span>
            <span>
              <strong>{gradingModeLabels[mode]}</strong>
              <small>{description(mode, type)}</small>
            </span>
            <TildeOpcion />
          </label>
        ))}
      </div></div>
    </fieldset>
  );
}
