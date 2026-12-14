const renewalDay = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'long', timeZone: 'America/Argentina/Buenos_Aires' });

/** Day and month the AI balance renews, in Buenos Aires time («1 de diciembre»). */
export const aiRenewalDay = (renewsAt: string) => renewalDay.format(new Date(renewsAt));
