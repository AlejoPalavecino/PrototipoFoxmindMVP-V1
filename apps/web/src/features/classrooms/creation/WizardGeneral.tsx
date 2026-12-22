import type { Payload } from '../../../../../../src/core/contracts/classrooms.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Boton, Campo, Desplegable } from '../../../../../shared-ui/rediseno/index.ts';
export function WizardGeneral({
  payload,
  zones,
  onUpdate,
  changingZone = false,
  onToggleZone,
}: {
  payload: Payload;
  zones: { value: string; label: string }[];
  onUpdate: (key: keyof Payload, value: unknown) => void;
  changingZone?: boolean;
  onToggleZone?: () => void;
}) {
  const zone = zones.find(item => item.value === payload.timezone)?.label ?? payload.timezone ?? 'UTC';
  return (
    <div className="fmr-asist-datos">
      <Campo id="aula-nombre" label="Nombre del aula" required autoFocus placeholder="Por ejemplo: Fotografía y luz" maxLength={120}
        value={payload.name ?? ''} onChange={event => onUpdate('name', event.target.value)} />
      <div className="fmr-asist-tres">
        <Campo id="aula-materia" label="Materia" required placeholder="Por ejemplo: Fotografía" maxLength={120}
          value={payload.subject ?? ''} onChange={event => onUpdate('subject', event.target.value)} />
        <Campo id="aula-grupo" label="Grupo o división" required placeholder="Por ejemplo: 3.º A" maxLength={60}
          value={payload.division ?? ''} onChange={event => onUpdate('division', event.target.value)} />
        <Campo id="aula-ciclo" label="Ciclo lectivo" type="number" required min="1" max="9999" value={payload.academicYear ?? ''}
          onChange={event => onUpdate('academicYear', event.target.value ? Number(event.target.value) : undefined)} />
      </div>
      <div className="fmr-asist-zona">
        <FoxmindIcon name="clock" />
        <div>
          {changingZone ? (
            <div className="fmr-campo">
              <label htmlFor="aula-zona">Zona horaria</label>
              <Desplegable id="aula-zona-lista" botonId="aula-zona" label="Zona horaria" ancho options={zones}
                value={payload.timezone ?? 'UTC'} onChange={value => onUpdate('timezone', value)} />
            </div>
          ) : <b>{zone}</b>}
          <p>Zona horaria del aula. Se usa para las entregas y queda fija al crearla.</p>
        </div>
        <Boton tamano="ch" aria-expanded={changingZone} onClick={onToggleZone}>{changingZone ? 'Listo' : 'Cambiar'}</Boton>
      </div>
    </div>
  );
}
