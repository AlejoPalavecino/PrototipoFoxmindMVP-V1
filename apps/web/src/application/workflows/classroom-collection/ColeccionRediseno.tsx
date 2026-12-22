import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { ClassroomCodePreview, Classroom, Draft, Invitation } from '../../../../../../src/core/contracts/classrooms.ts';
import { Boton, ConfirmacionComoAviso, Dialogo, EstadoCarga, EstadoError, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import type { AccountUser } from '../../../features/identity/index.ts';
import { AulaCreada, ColeccionAulas, IngresoConCodigo, InvitationBatchDialog, InvitacionesEnLinea, collectionLabels, type DatosAulaCreada } from '../../../features/classrooms/index.ts';
import { ArmazonRediseno } from '../../navigation/armazon-rediseno.tsx';

export interface SesionRediseno { user: AccountUser; onCerrarSesion: () => void; cerrando?: boolean }
type Parte = keyof typeof collectionLabels;

/**
 * Mis aulas dentro del menú del rediseño (corte 5, parte 5b.1). Sólo dibuja: el estado, la carga y las operaciones
 * siguen en `ClassroomsApp`, que vuelve al tema anterior mientras el asistente o un aula están abiertos.
 */
export function ColeccionRediseno(props: {
  sesion: SesionRediseno; accountRole: 'teacher' | 'student';
  data: { teach?: Classroom[]; study?: Classroom[]; drafts?: Draft[]; invitations?: Invitation[] };
  errors: Partial<Record<Parte, unknown>>; onReload: (part?: Parte) => void;
  aviso?: { texto: string; tipo: 'info' | 'success' }; onAvisoMostrado: () => void; error: string; onRetry: () => void;
  coleccion: { key: string; initialState: 'active' | 'pending'; search: string; onSearch: (value: string) => void; busy: boolean;
    onCreate: () => void; onJoin: () => void; onContinue: (id: string) => void; onDelete: (draft: Draft) => void; onEnter: (id: string) => void };
  invitacion: { requested?: string; onAccept: (invitation: Invitation) => Promise<void> };
  ingreso: { abierto: boolean; code: string; onCode: (value: string) => void; preview: ClassroomCodePreview | null; error: string;
    onSubmit: () => void; onClose: () => void };
  /** El aula recién creada; con `invitando`, el diálogo pasa a las invitaciones por correo. */
  creada?: { aula: DatosAulaCreada; invitando?: ClassroomClient; onDespues: () => void; onInvitar: () => void };
  borrado: { borrador: Draft | null; error: string; onConfirm: () => void; onCancel: () => void };
}) {
  const { sesion, accountRole, data, errors, coleccion, invitacion, ingreso, borrado } = props;
  const { key, ...resto } = coleccion;
  const pedida = invitacion.requested?.toLowerCase();
  const perdida = Boolean(data.invitations && pedida && !data.invitations.some(item => item.id.toLowerCase() === pedida));
  return <ArmazonRediseno user={sesion.user} actual="/mis-aulas" principalId="classroom-main" onCerrarSesion={sesion.onCerrarSesion} cerrando={sesion.cerrando}>
    <main id="classroom-main" className="fmr-coleccion-principal" tabIndex={-1}>
      {/* La confirmación sale como aviso, arriba a la derecha, sin correr la página. Suelta, sin avisos, queda escrita. */}
      <ConfirmacionComoAviso texto={props.aviso?.texto} tipo={props.aviso?.tipo === 'info' ? 'info' : 'ok'} onMostrado={props.onAvisoMostrado}>
        {props.aviso ? <Nota tono={props.aviso.tipo === 'success' ? 'ok' : 'info'}>{props.aviso.texto}</Nota> : null}
      </ConfirmacionComoAviso>
      {props.error ? <EstadoError titulo={props.error} onReintentar={props.onRetry} /> : null}
      {perdida ? <Nota>Esta invitación no está pendiente para la cuenta actual.
        Puede haber vencido, haberse usado o corresponder a otro correo. Revisá tus invitaciones o cambiá de cuenta desde tu perfil.</Nota> : null}
      {(Object.keys(collectionLabels) as Parte[]).map(parte => errors[parte]
        ? <EstadoError key={parte} titulo={`No pudimos cargar ${collectionLabels[parte]}.`} onReintentar={() => props.onReload(parte)} /> : null)}
      {!data.teach && !errors.rooms ? <EstadoCarga texto="Cargando tus aulas…" /> : null}
      {data.teach && data.study ? <ColeccionAulas key={key} {...resto} accountRole={accountRole} teach={data.teach} study={data.study} drafts={data.drafts}
        invitaciones={accountRole === 'student' && data.invitations?.length
          ? <InvitacionesEnLinea items={data.invitations} requested={invitacion.requested} onAccept={invitacion.onAccept} /> : null} /> : null}
    </main>
    {ingreso.abierto ? <IngresoConCodigo code={ingreso.code} onCode={ingreso.onCode} preview={ingreso.preview} error={ingreso.error}
      busy={coleccion.busy} onSubmit={ingreso.onSubmit} onClose={ingreso.onClose} /> : null}
    {props.creada ? props.creada.invitando
      ? <InvitationBatchDialog api={props.creada.invitando} classroomId={props.creada.aula.id} aula={props.creada.aula.nombre} codigo={props.creada.aula.codigo}
        onClose={props.creada.onDespues} onChanged={async () => {}} />
      : <AulaCreada aula={props.creada.aula} onDespues={props.creada.onDespues} onInvitar={props.creada.onInvitar} /> : null}
    {borrado.borrador ? <Dialogo alerta="pensando" titulo="¿Eliminar este borrador?" onClose={() => { if (!coleccion.busy) borrado.onCancel(); }}
      pie={<>
        <Boton disabled={coleccion.busy} onClick={borrado.onCancel}>Cancelar</Boton>
        <Boton variante="primario" ocupado={coleccion.busy} onClick={borrado.onConfirm}>Eliminar borrador</Boton>
      </>}>
      <p>Vas a eliminar «{borrado.borrador.payload.name || 'Aula sin nombre'}». Se perderán los datos guardados de esta creación. Esta acción no se puede deshacer.</p>
      {borrado.error ? <p className="fmr-invitacion-error" role="alert">{borrado.error}</p> : null}
    </Dialogo> : null}
  </ArmazonRediseno>;
}
