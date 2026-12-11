import type { NextApiRequest, NextApiResponse } from 'next';

// API sintética para recorrer el acceso del rediseño en navegador. Sin servicios, credenciales ni datos reales.
// El modo sale de la cookie `modo` que pone el recorrido: las páginas de cuenta no mandan Referer.
const persona = { id: 'u-sintetica', firstName: 'Ada', lastName: 'Prueba', email: 'ada.prueba@example.test', accountRole: 'student' };
export default async function api(req: NextApiRequest, res: NextApiResponse) {
  const path = '/' + (req.query.path as string[]).join('/');
  const modo = req.cookies.modo ?? 'anonimo';
  res.setHeader('Cache-Control', 'no-store');
  if (path === '/auth/csrf') return res.json({ csrfToken: 'sintetico' });
  if (path === '/auth/session') {
    if (modo === 'sin-sesion') return res.status(503).json({ error: { code: 'SERVICE_UNAVAILABLE' } });
    if (modo === 'sin-verificar') return res.json({ authenticated: true, user: { ...persona, emailVerified: false } });
    if (modo === 'verificada') return res.json({ authenticated: true, user: { ...persona, emailVerified: true } });
    return res.json({ authenticated: false });
  }
  if (req.method !== 'POST') return res.status(404).json({ error: { code: 'NOT_FOUND' } });
  if (modo === 'cupo') { res.setHeader('Retry-After', '60'); return res.status(429).json({ error: { code: 'RATE_LIMITED' } }); }
  if (path === '/auth/login') return res.status(401).json({ error: { code: 'AUTHENTICATION_FAILED' } });
  if (path === '/auth/register' || path === '/auth/password-recovery/request') return res.status(202).json({ status: 'accepted' });
  return res.status(404).json({ error: { code: 'NOT_FOUND' } });
}
