import { rediseñoFoxy } from '../../../../../shared-ui/rediseno/index.ts';
import { activityDate } from '../../../../../shared-ui/academic-date.ts';

export type ReceiptData = { submittedAt: string | null; submittedLate: boolean | null; appliedDeadlineAt: string | null };

export function AttemptReceipt({ delivery, title, zone, number, content, children }: {
  delivery: ReceiptData; title: string | null; zone: string; number: number; content: string; children?: React.ReactNode;
}) {
  const { src, width, height } = rediseñoFoxy.exito;
  return <section className="fmr-res-comprobante" aria-label="Comprobante de entrega">
    <img src={src} width={150} height={Math.round(150 * height / width)} alt="" />
    <p className="fmr-act-etq" data-tono="ok"><i />Entrega confirmada</p>
    <h2 tabIndex={-1}>Listo, tu trabajo llegó.</h2>
    <p>Podés cerrar esta pantalla. Tu entrega quedó confirmada.</p>
    <dl className="fmr-datos" aria-label={title ?? 'Actividad'}>
      <div><dt>Recibida</dt><dd>{delivery.submittedAt ? <time dateTime={delivery.submittedAt}>
        {new Date(delivery.submittedAt).toLocaleString('es-AR', { timeZone: zone, dateStyle: 'medium', timeStyle: 'short' })}
      </time> : 'No disponible'}</dd></div>
      <div><dt>Contenido</dt><dd>{content}</dd></div>
      <div><dt>Intento {number}</dt><dd>{delivery.submittedLate === null ? 'Sólo consulta' : delivery.submittedLate ? 'Fuera de plazo' : 'A tiempo'}</dd></div>
      {delivery.appliedDeadlineAt ? <div><dt>Plazo aplicado</dt><dd>{activityDate(delivery.appliedDeadlineAt, zone)}</dd></div> : null}
    </dl>
    <p>Ahora sigue la mirada de tu docente: te avisamos cuando publique la devolución.</p>
    {children}
  </section>;
}
