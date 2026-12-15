import { isAiBudgetRejectionCode, readAiMonthlyQuotaExhausted, readAiMonthlyQuotaRejection } from './ai-quota.ts';
import { aiRenewalDay } from '../domain/shared/renewal-day.ts';

const where = 'Mirá tu saldo al pie del menú.';

/**
 * What every screen says when the API rejects an AI request for budget reasons.
 * The balance is shown as a percentage at the foot of the menu, so no dollar amounts here;
 * with the monthly rejection detail it also says when the balance renews. The detail is either the rejection of a
 * request whose cost is known, or the balance a job found exhausted before it ran (P3), which carries no cost.
 */
export function aiBudgetMessage(code: string | null | undefined, detail?: unknown): string | undefined {
  if (!isAiBudgetRejectionCode(code)) return undefined;
  if (code === 'AI_GLOBAL_DAILY_BUDGET_EXCEEDED')
    return 'FoxMind alcanzó su límite diario general de IA. Se renueva a la medianoche, hora de Buenos Aires.';
  if (code === 'AI_BUDGET_EXCEEDED') return 'No se pudo reservar saldo de IA para este pedido. Volvé a intentar.';
  const quota = readAiMonthlyQuotaRejection(detail) ?? readAiMonthlyQuotaExhausted(detail);
  if (!quota) return `Tu saldo de IA de este mes no alcanza para este pedido. ${where}`;
  const lead = quota.availableMicrousd > 0 ? 'Tu saldo de IA de este mes no alcanza para este pedido.' : 'No te queda saldo de IA este mes.';
  return `${lead} Se renueva el ${aiRenewalDay(quota.renewsAt)}. ${where}`;
}
