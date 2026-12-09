import { useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { useResetOnChange } from '../../../../../shared-ui/use-reset-on-change.ts';
import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import { Cover, coverOptions } from '../../../../../shared-ui/academic-cover.tsx';
import { claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';

type Settings = {
  name: string;
  subject: string;
  division: string;
  academicYear: number;
  aiGradingEnabled: boolean;
  coverKey: string;
};
type Confirmation = { title: string; text: string; run: () => Promise<void>; scope?: string } | null;
type Props = {
  api: ClassroomClient;
  id: string;
  room: Detail;
  settings: Settings;
  setSettings: Dispatch<SetStateAction<Settings>>;
  settingsRevision: string;
  setSettingsRevision: Dispatch<SetStateAction<string>>;
  settingsConflict: boolean;
  setSettingsConflict: Dispatch<SetStateAction<boolean>>;
  reloadSettings: () => Promise<void>;
  isCurrentRoom: () => boolean;
  busy: boolean;
  load: () => Promise<void>;
  action: (task: () => Promise<void>, section?: string) => Promise<void>;
  setNotice: Dispatch<SetStateAction<string>>;
  setConfirm: Dispatch<SetStateAction<Confirmation>>;
  /** Código e invitaciones, que se mudan de Estudiantes a Ajustes (5g), y cómo invitar por correo. */
  acceso?: ReactNode;
  onInvite?: () => void;
};
/** Ajustes del aula con el rediseño (5g): datos, corrección asistida, portada, código e invitaciones y estado. */
export function ClassroomSettings({
  api,
  id,
  room,
  settings,
  setSettings,
  settingsRevision,
  setSettingsRevision,
  settingsConflict,
  setSettingsConflict,
  reloadSettings,
  isCurrentRoom,
  busy,
  load,
  action,
  setNotice,
  setConfirm,
  acceso,
  onInvite,
}: Props) {
  const persistedSettings = useMemo(
    () => ({
      name: room.name,
      subject: room.subject,
      division: room.division,
      academicYear: room.academicYear,
      coverKey: room.coverKey,
      aiGradingEnabled: room.aiGradingEnabled ?? false,
    }),
    [room.name, room.subject, room.division, room.academicYear, room.aiGradingEnabled, room.coverKey],
  );
  const [savedSettings, setSavedSettings] = useState(persistedSettings);
  const [saved, setSaved] = useState(false);
  useResetOnChange([id, persistedSettings], () => setSavedSettings(persistedSettings));
  const dirty = (Object.keys(settings) as (keyof Settings)[]).some(key => settings[key] !== savedSettings[key]);
  const covers = coverOptions(room.coverKey);
  // The service may be unavailable: then it can still be turned off, never on.
  const aiLocked = room.aiGradingAvailable === false && !settings.aiGradingEnabled;
  const aiTitle = `classroom-ai-grading-${id}`;
  const boton = claseBoton({ tamano: 'ch' });
  return (
    <div className="fmr-ajustes">
      {settingsConflict ? (
        <p className="fmr-aula-aviso" data-tipo="error" role="alert">
          La configuración cambió. Tu borrador se conserva.{' '}
          <button type="button" className={boton} onClick={() => void reloadSettings()}>Recargar configuración</button>
        </p>
      ) : null}
      <form
        className="fmr-ajustes-tarjeta"
        onSubmit={event => {
          event.preventDefault();
          void action(async () => {
            const { aiGradingEnabled, ...classroomSettings } = settings;
            const saved = await api.call<{ revision: string }>(`/${id}/settings`, 'PATCH', {
              ...classroomSettings,
              ...(room.aiGradingAvailable === false && aiGradingEnabled ? {} : { aiGradingEnabled }),
              revision: settingsRevision,
            });
            if (!isCurrentRoom()) return;
            setNotice('Cambios guardados.');
            setSettingsConflict(false);
            setSavedSettings(settings);
            setSaved(true);
            setSettingsRevision(saved.revision);
            await load();
          });
        }}
      >
        <div><h2>Datos del aula</h2><p className="fmr-ajustes-tenue">Así la ven vos y tu grupo.</p></div>
        <fieldset disabled={busy || room.archived}>
          <section className="fmr-ajustes-datos" aria-label="Datos del aula">
            {(['name', 'subject', 'division'] as const).map(key => (
              <div key={key} className="fmr-campo">
                <label htmlFor={`aula-${key}-${id}`}>{key === 'name' ? 'Nombre del aula' : key === 'subject' ? 'Materia' : 'Grupo'}</label>
                <input
                  id={`aula-${key}-${id}`}
                  className="fmr-entrada"
                  required
                  maxLength={key === 'division' ? 60 : 120}
                  value={settings[key]}
                  onChange={e => setSettings(previous => ({ ...previous, [key]: e.target.value }))}
                />
              </div>
            ))}
            {/* El año se conserva como dato de sólo lectura: se define al crear el aula (regla vigente sobre la maqueta). */}
            <div className="fmr-ajustes-anio">
              <p className="classroom-settings-readonly">
                <span>Ciclo lectivo</span>
                <b>{room.academicYear}</b>
                <small>Se define al crear el aula.</small>
              </p>
            </div>
          </section>
          <section className="fmr-ajustes-ia" aria-labelledby={aiTitle}>
            <div>
              <h3 id={aiTitle}>Corrección asistida</h3>
              <p>
                Con cada entrega nueva, Foxy prepara una propuesta privada de corrección. Vos la revisás, la usás o la
                descartás antes de publicar. Cada propuesta usa tu saldo de IA.
              </p>
              {aiLocked ? (
                <p className="fmr-ajustes-tenue">
                  La corrección asistida no está disponible en este momento, así que todavía no se puede activar.
                </p>
              ) : null}
            </div>
            <button
              type="button"
              role="switch"
              className="fmr-interruptor"
              aria-checked={settings.aiGradingEnabled}
              aria-labelledby={aiTitle}
              disabled={aiLocked}
              onClick={() => setSettings(previous => ({ ...previous, aiGradingEnabled: !previous.aiGradingEnabled }))}
            >
              <span aria-hidden="true" />
              <b>{settings.aiGradingEnabled ? 'Activada' : 'Desactivada'}</b>
            </button>
          </section>
          <section className="fmr-ajustes-portadas" aria-label="Portada">
            <h3>Portada</h3>
            <div>
              {covers.map(cover => (
                <label key={cover.key}>
                  <input
                    type="radio"
                    name="classroom-cover"
                    value={cover.key}
                    checked={settings.coverKey === cover.key}
                    onChange={() => setSettings(previous => ({ ...previous, coverKey: cover.key }))}
                  />
                  <Cover kind={cover.key} />
                  <span>{cover.label}</span>
                </label>
              ))}
            </div>
          </section>
        </fieldset>
        <footer className="fmr-ajustes-guardar">
          <p role="status">
            {dirty ? 'Tenés cambios sin guardar.' : saved ? 'Cambios guardados.' : 'Los cambios se aplican al guardar.'}
          </p>
          <button className={claseBoton({ variante: 'primario' })} type="submit" disabled={busy || room.archived}>
            {busy ? 'Guardando cambios…' : 'Guardar cambios'}
          </button>
        </footer>
      </form>
      {acceso ? (
        <section className="fmr-ajustes-tarjeta" aria-labelledby={`aula-acceso-${id}`}>
          <div className="fmr-ajustes-fila">
            <div><h2 id={`aula-acceso-${id}`}>Código de acceso</h2><p className="fmr-ajustes-tenue">Con este código tus estudiantes entran al aula.</p></div>
            {onInvite ? <button type="button" className={boton} disabled={busy || room.archived} onClick={onInvite}>
              <FoxmindIcon name="users" />Invitar por correo</button> : null}
          </div>
          {acceso}
        </section>
      ) : null}
      <section className="fmr-ajustes-tarjeta fmr-ajustes-fila" data-archived={room.archived} aria-labelledby={`aula-estado-${id}`}>
        <div>
          <h2 id={`aula-estado-${id}`}>Estado del aula</h2>
          {room.archived ? <p><strong>Archivada · solo consulta</strong></p> : null}
          <p className="fmr-ajustes-tenue">
            {room.archived
              ? 'Se habilitarán las acciones habituales. Los plazos existentes se conservan.'
              : 'Archivar conserva las clases, las entregas y las devoluciones para consultarlas después.'}
          </p>
        </div>
        <button
          type="button"
          className={boton}
          disabled={busy}
          onClick={() =>
            setConfirm({
              title: room.archived ? 'Reactivar aula' : 'Archivar aula',
              text: room.archived
                ? 'La reactivación no modifica fechas límite ni historial.'
                : 'Mientras esté archivada, no se podrán realizar cambios ni nuevas inscripciones.',
              run: async () => {
                await api.call(`/${id}/archive`, 'POST', {
                  archived: !room.archived,
                  revision: room.revision,
                });
                await load();
              },
            })
          }
        >
          <FoxmindIcon name="folder" />
          {room.archived ? 'Reactivar aula' : 'Archivar aula'}
        </button>
      </section>
    </div>
  );
}
