import { readAiMonthlyQuotaRejection } from '../../../../../../src/core/contracts/ai-quota.ts';
import { ClientError } from '../../../../../../src/core/contracts/client-error.ts';

// El saldo de IA se cuenta en porcentaje, como en el menú: acá no se muestran montos de dinero, sólo cuándo se renueva.
const renovacion = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'long', timeZone: 'America/Argentina/Buenos_Aires' });
const messages: Record<string, string> = {
  AI_INPUT_LIMIT:
    'El material supera el límite para una generación. Organizalo en carpetas más pequeñas o revisá el aula vinculada.',
  TOPICS_REQUIRED: 'Elegí al menos un tema en Temas y fuentes para practicar.',
  REVISION_CONFLICT:
    'La carpeta cambió en otra pestaña. Conservamos tu edición: actualizá la carpeta antes de volver a guardar.',
  CONFLICT: 'La carpeta cambió. Conservamos tu edición; actualizá antes de volver a guardar.',
  AUTH_REQUIRED: 'Tu sesión finalizó. Volvé a iniciar sesión.',
  FORBIDDEN: 'Esta carpeta es privada o tu cuenta no tiene acceso.',
  EMAIL_VERIFICATION_REQUIRED: 'Verificá tu correo para estudiar.',
  QUOTA_EXCEEDED: 'Alcanzaste el espacio disponible. Tus materiales siguen guardados.',
  AI_UNAVAILABLE: 'Foxy no está disponible por ahora. Conservamos tus entradas; volvé a intentar.',
  AI_BUSY: 'Foxy está ocupado con otra solicitud. Esperá un momento y volvé a intentar.',
  AI_TIMEOUT: 'Foxy alcanzó el tiempo máximo para responder. Podés volver a intentar.',
  AI_RATE_LIMITED: 'El proveedor de IA alcanzó una cuota de solicitudes. Esperá antes de volver a intentar.',
  AI_MONTHLY_BUDGET_EXCEEDED: 'El saldo mensual de IA disponible no alcanza para esta generación. Revisá tu saldo en el menú.',
  AI_BUDGET_EXCEEDED:
    'No se pudo reservar saldo de IA para esta generación. Podés volver a intentar.',
  AI_GLOBAL_DAILY_BUDGET_EXCEEDED:
    'FoxMind alcanzó su cupo diario de IA. Se renueva a la medianoche, hora de Buenos Aires. Podés volver a intentar después.',
  AI_FAILED: 'Foxy no pudo terminar. Conservamos tus entradas; volvé a intentar.',
  PENDING:
    'La solicitud sigue en proceso. Esperá y actualizá la carpeta antes de volver a intentar.',
  SOURCES_INSUFFICIENT: 'Faltan fuentes legibles para responder. Agregá material a la carpeta.',
  FILE_NOT_READY: 'El archivo todavía está en validación. Consultá su estado para continuar.',
  CSRF_INVALID: 'La sesión cambió. Volvé a intentar.',
  INVALID_INPUT: 'Revisá los datos ingresados.',
  NOT_FOUND: 'No encontramos la carpeta o el recurso.',
};
export class StudyError extends ClientError {
  constructor(code: string, status: number, detail?: unknown) {
    const quota = code === 'AI_MONTHLY_BUDGET_EXCEEDED' ? readAiMonthlyQuotaRejection(detail) : undefined;
    super(
      code,
      status,
      quota ? `${quota.availableMicrousd > 0 ? 'Tu saldo de IA de este mes no alcanza para esta generación.' : 'No te queda saldo de IA este mes.'}
        Se renueva el ${renovacion.format(new Date(quota.renewsAt))}. Revisá tu saldo en el menú.`.replace('.\n        ', '. ')
        : messages[code] ?? 'No pudimos completar la acción. Conservamos lo que escribiste; volvé a intentar.',
    );
  }
}
