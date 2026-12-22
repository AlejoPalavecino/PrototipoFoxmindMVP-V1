import { useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { useResetOnChange } from '../../../../../shared-ui/use-reset-on-change.ts';
import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import { coverOptions } from '../../../../../shared-ui/academic-cover.tsx';
import { archiveClassroom, saveClassroomSettings } from './settings-api.ts';
import type { ConfirmacionAula } from '../confirmacion.ts';
import { Boton, Campo, EstadoVista, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import { learningCover } from '../../../../../shared-ui/covers.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';

type Settings = {
  name: string;
  subject: string;
  division: string;
  academicYear: number;
  coverKey: string;
};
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
  setConfirm: Dispatch<SetStateAction<ConfirmacionAula>>;
  /** Código e invitaciones, que se mudan de Estudiantes a Ajustes (5g). Lo arma el aula. */
  acceso?: ReactNode;
};
/** Ajustes del aula con el rediseño (5g): datos, portada, código e invitaciones y estado. */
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
}: Props) {
  const persistedSettings = useMemo(
    () => ({
      name: room.name,
      subject: room.subject,
      division: room.division,
      academicYear: room.academicYear,
      coverKey: room.coverKey,
    }),
    [room.name, room.subject, room.division, room.academicYear, room.coverKey],
  );
  const [savedSettings, setSavedSettings] = useState(persistedSettings);
  const [saved, setSaved] = useState(false);
  useResetOnChange([id, persistedSettings], () => setSavedSettings(persistedSettings));
  const dirty = (Object.keys(settings) as (keyof Settings)[]).some(key => settings[key] !== savedSettings[key]);
  const covers = coverOptions(room.coverKey);
  return (
    <div className="fmr-ajustes">
      {settingsConflict ? (
        <Nota tono="error">
          La configuración cambió. Tu borrador se conserva.{' '}
          <Boton tamano="ch" onClick={() => void reloadSettings()}>Recargar configuración</Boton>
        </Nota>
      ) : null}
      <form
        className="fmr-ajustes-tarjeta"
        onSubmit={event => {
          event.preventDefault();
          void action(async () => {
            // AU-1: la corrección con IA es a pedido desde la mesa de corrección; Ajustes ya no la enciende.
            const saved = await saveClassroomSettings(api, id, {
              ...settings,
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
            <Campo id={`aula-name-${id}`} label="Nombre" required maxLength={120} value={settings.name}
              onChange={event => setSettings(previous => ({ ...previous, name: event.target.value }))} />
            <div className="fmr-ajustes-tres">
            <Campo id={`aula-subject-${id}`} label="Materia" required maxLength={120} value={settings.subject}
              onChange={event => setSettings(previous => ({ ...previous, subject: event.target.value }))} />
            <Campo id={`aula-division-${id}`} label="Grupo" required maxLength={60} value={settings.division}
              onChange={event => setSettings(previous => ({ ...previous, division: event.target.value }))} />
            {/* El año se conserva como dato de sólo lectura: se define al crear el aula (regla vigente sobre la maqueta). */}
            <div className="fmr-ajustes-anio">
              <p className="classroom-settings-readonly">
                <span>Ciclo lectivo</span>
                <b>{room.academicYear}</b>
                <small>Se define al crear el aula.</small>
              </p>
            </div>
            </div>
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
                  <img src={learningCover(cover.key)} alt="" width="104" height="78" loading="lazy" />
                  <span>{cover.label}</span>
                </label>
              ))}
            </div>
          </section>
        </fieldset>
        <footer className="fmr-ajustes-guardar">
          <Boton variante="primario" type="submit" disabled={busy || room.archived}>{busy ? 'Guardando cambios…' : 'Guardar cambios'}</Boton>
          <p role="status">
            {dirty ? 'Tenés cambios sin guardar.' : saved ? 'Cambios guardados.' : ''}
          </p>
        </footer>
      </form>
      {acceso ? (
        <section className="fmr-ajustes-tarjeta" aria-labelledby={`aula-acceso-${id}`}>
          <div><h2 id={`aula-acceso-${id}`}>Código de acceso</h2><p className="fmr-ajustes-tenue">Con este código tus estudiantes entran al aula.</p></div>
          {acceso}
        </section>
      ) : null}
      <section className="fmr-ajustes-tarjeta fmr-ajustes-fila" data-archived={room.archived} aria-labelledby={`aula-estado-${id}`}>
        <div>
          <h2 id={`aula-estado-${id}`}>{room.archived ? 'Aula archivada' : 'Archivar el aula'}</h2>
          {room.archived ? <EstadoVista estado="archivada">Archivada · solo consulta</EstadoVista> : null}
          <p className="fmr-ajustes-tenue">
            {room.archived
              ? 'Al reactivarla vuelven las acciones habituales. Los plazos existentes se conservan.'
              : 'Deja de recibir entregas y pasa a «Archivadas» con todo su historial. Podés reactivarla cuando quieras.'}
          </p>
        </div>
        <Boton disabled={busy} onClick={() =>
          setConfirm({
            title: room.archived ? '¿Reactivar esta aula?' : '¿Archivar esta aula?',
            confirmLabel: room.archived ? 'Reactivar' : 'Archivar',
            foxy: room.archived ? 'pizarron' : 'puf',
            text: room.archived
              ? 'Vuelve a «Activas» y admite cambios e inscripciones. No se modifican las fechas límite ni el historial.'
              : 'Deja de recibir entregas, cambios e inscripciones y pasa a «Archivadas» con todo su historial. Podés reactivarla cuando quieras.',
            run: async () => {
              await archiveClassroom(api, id, { archived: !room.archived, revision: room.revision });
              await load();
            },
          })
        }>
          <FoxmindIcon name={room.archived ? 'refresh' : 'archive'} />
          {room.archived ? 'Reactivar aula' : 'Archivar aula'}
        </Boton>
      </section>
    </div>
  );
}
