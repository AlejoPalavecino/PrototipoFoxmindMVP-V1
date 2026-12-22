import type { InboxNotification, NotificationKind } from '../../../../../../src/core/contracts/notifications.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import { describeNotice, groupNotices, noticeTime, notificationKinds } from './notice-presentation.ts';
import { Dialogo, Segmentado, claseBoton, rediseñoFoxy } from '../../../../../shared-ui/rediseno/index.ts';

export interface PropsCentro {
  role: 'teacher' | 'student';
  items: InboxNotification[] | null;
  unread: number;
  total: number;
  onlyUnread: boolean;
  kind: NotificationKind;
  error: string;
  status: string;
  busy: boolean;
  writing?: boolean;
  hasCounts?: boolean;
  unavailable?: boolean;
  onDismissUnavailable?(): void;
  more: boolean;
  onFilter(read: boolean, kind: NotificationKind): void;
  onReadAll(): void;
  onToggle(item: InboxNotification, trigger?: HTMLElement): void;
  onOpen(item: InboxNotification, trigger?: HTMLElement): void;
  onReload(): void;
  onMore(): void;
}

const cuenta = (valor: number) => `${valor} ${valor === 1 ? 'notificación sin leer' : 'notificaciones sin leer'}`;

/**
 * Centro de avisos del rediseño (corte 13, parte 13a). Dibuja lo que `Notifications` ya lee y decide: filtros, páginas,
 * lecturas y destinos no cambian. No usa hooks ni componentes con estado propio salvo el diálogo, para que la vista se
 * pueda recorrer entera en las pruebas. Sin «Deshacer» (NO-2) ni agrupación de entregas (NO-3).
 */
export function CentroAvisos(props: PropsCentro) {
  const { role, items, unread, total, onlyUnread, kind, error, status, busy, more,
    writing, hasCounts = items !== null, unavailable, onDismissUnavailable,
    onFilter, onReadAll, onToggle, onOpen, onReload, onMore } = props;
  const cargando = !items && !error;
  const vacio = items?.length === 0 && !error && !busy;
  const foxy = rediseñoFoxy[onlyUnread && total ? 'exito' : 'sillon'];
  return <div className="fmr-nt">
    <header className="fmr-nt-cab">
      <div>
        <h1>Notificaciones</h1>
        <p>{hasCounts ? unread ? `Tenés ${cuenta(unread)}.` : 'Estás al día.'
          : role === 'teacher' ? 'Las novedades de tus aulas.' : 'Lo nuevo en tus aulas y tu agenda.'}</p>
      </div>
      <button type="button" className={claseBoton({ tamano: 'ch' })} disabled={cargando || busy || !unread} onClick={onReadAll}>
        <FoxmindIcon name="check" />Marcar todas como leídas
      </button>
    </header>
    <section className="fmr-nt-contenido" aria-label="Tu bandeja de notificaciones">
      <div className="fmr-nt-filtros">
        <Segmentado etiqueta="Estado de lectura" clase="fmr-nt-lectura" disabled={writing} valor={onlyUnread ? 'unread' : 'all'}
          onElegir={estado => onFilter(estado === 'unread', kind)} opciones={[
            { valor: 'all', contenido: <>Todas <span className="fmr-nt-cuenta">{hasCounts ? total : '—'}</span></> },
            { valor: 'unread', contenido: <>Sin leer <span className="fmr-nt-cuenta" data-neutra={!unread || undefined}>{hasCounts ? unread : '—'}</span></> }]} />
        <Segmentado etiqueta="Tipo de notificación" clase="fmr-nt-tipos" disabled={writing} valor={kind} onElegir={value => onFilter(onlyUnread, value)}
          opciones={(Object.entries(notificationKinds) as [NotificationKind, typeof notificationKinds[NotificationKind]][])
            .map(([valor, { label, icon }]) => ({ valor, contenido: <><FoxmindIcon name={icon} />{label}</> }))} />
      </div>
      <p className={status ? 'fmr-nt-hecho' : 'fmr-solo-lector'} role="status" aria-atomic="true">
        {status ? <><FoxmindIcon name="check" />{status}</> : null}
      </p>
      <div className="fmr-nt-bandeja">
      {error ? <div className="fmr-nota fmr-nt-error" data-tono="error" role="alert"><span>{error}</span>
        <button type="button" className={claseBoton({ tamano: 'ch' })} disabled={busy} onClick={onReload}>Actualizar notificaciones</button></div> : null}
      {cargando ? <div className="fmr-carga" role="status">
        <span className="fmr-solo-lector">Cargando notificaciones…</span><i aria-hidden="true" /><i aria-hidden="true" /><i aria-hidden="true" />
      </div> : null}
      <div className="fmr-nt-lista" aria-busy={busy || cargando}>
        {vacio ? <div className="fmr-estado">
          <img src={foxy.src} width={foxy.width} height={foxy.height} alt="" />
          <div>
            <h3>{!total ? 'Las próximas novedades llegan acá' : onlyUnread ? 'No te queda nada por leer' : 'No hay avisos de este tipo'}</h3>
            <p>{!total ? 'Cuando haya una entrega, una devolución, una invitación o un evento, aparece acá.'
              : onlyUnread ? kind !== 'all' && unread ? 'No te quedan avisos de este tipo sin leer.' : 'Podés volver a ver todos tus avisos cuando quieras.'
                : 'Elegí otro tipo para seguir revisando tu bandeja.'}</p>
            {total ? <button type="button" className={claseBoton({ tamano: 'ch' })} onClick={() => onFilter(false, 'all')}>Ver todas</button>
              : <a className={claseBoton({ tamano: 'ch' })} href="/inicio">Volver al inicio</a>}
          </div>
        </div> : null}
        {items && groupNotices(items).map(grupo => <section key={grupo.label} className="fmr-nt-grupo" aria-label={grupo.label}>
          <h2>{grupo.label} <span>{grupo.items.length}</span></h2>
          {grupo.items.map(item => {
            const aviso = describeNotice(item);
            const alternar = item.readAt ? 'Marcar como no leída' : 'Marcar como leída';
            return <article key={item.id} className="fmr-nt-fila" data-notice-id={item.id} data-sin-leer={!item.readAt || undefined}>
              <span className="fmr-nt-sello" data-tono={aviso.tone}><FoxmindIcon name={aviso.icon} /></span>
              <div className="fmr-nt-texto">
                <h3>{aviso.title}</h3>
                {aviso.body ? <p>{aviso.body}</p> : null}
                {aviso.source ? <small>{aviso.source}</small> : null}
              </div>
              <div className="fmr-nt-lado">
                <time dateTime={item.createdAt}>{noticeTime(item.createdAt, grupo.recent)}</time>
                {!item.readAt ? <i className="fmr-nt-pto" role="img" aria-label="Sin leer" /> : null}
              </div>
              <div className="fmr-nt-acciones">
                <button type="button" className="fmr-nt-abrir" disabled={busy}
                  aria-haspopup={item.eventType === 'AGENDA_REMINDER' || item.eventType === 'CLASSROOM_INVITATION' ? 'dialog' : undefined}
                  onClick={event => onOpen(item, event?.currentTarget)}>{aviso.action}<FoxmindIcon name="chevron-right" /></button>
                <button type="button" className="fmr-icono" disabled={busy} title={alternar} aria-label={`${alternar}: ${aviso.title}`}
                  onClick={event => onToggle(item, event?.currentTarget)}><FoxmindIcon name={item.readAt ? 'mail' : 'check'} /></button>
              </div>
            </article>;
          })}
        </section>)}
      </div>
      {more ? <button type="button" className={claseBoton({ ancho: true })} disabled={busy} onClick={onMore}>Cargar más notificaciones</button> : null}
      </div>
      <p className="fmr-nt-nota">Leer un aviso no confirma una entrega ni acepta una invitación.</p>
    </section>
    {unavailable && onDismissUnavailable ? <Dialogo titulo="Este contenido ya no está disponible" onClose={onDismissUnavailable}
      pie={<button type="button" className={claseBoton({ variante: 'primario' })} onClick={onDismissUnavailable}>Volver a notificaciones</button>}>
      <p>Puede haberse retirado o puede que ya no tengas acceso. Podés seguir revisando tus otras notificaciones.</p>
    </Dialogo> : null}
  </div>;
}
