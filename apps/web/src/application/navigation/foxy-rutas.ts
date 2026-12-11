// Direcciones de Foxy AI (FX-11, corte 9): `/foxy-ai` y `/foxy-ai/<conversación>`.
// La forma vieja `/foxy-ai?chat=<id>` redirige del lado del servidor.
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu;

/** La dirección de una conversación, o la de Foxy AI sin conversación. */
export function foxyHref(chat?: string | null): string {
  return chat && uuid.test(chat) ? `/foxy-ai/${chat.toLowerCase()}` : '/foxy-ai';
}

/** Lee la dirección: `{ chat }` si es de Foxy y válida (sin consulta), `null` si no. */
export function rutaFoxy(value: string): { chat: string | null } | null {
  if (value === '/foxy-ai' || value === '/foxy-ai/') return { chat: null };
  const match = /^\/foxy-ai\/([^/?#]+)\/?$/u.exec(value);
  return match && uuid.test(match[1]!) ? { chat: match[1]!.toLowerCase() } : null;
}

/** La conversación de la dirección vieja `?chat=<id>`: sólo una y válida. */
export function foxyThreadId(search?: string): string | null {
  const values = new URLSearchParams(search).getAll('chat');
  return values.length === 1 && uuid.test(values[0]!) ? values[0]!.toLowerCase() : null;
}

/** Adónde lleva una dirección de Foxy que no es la propia: la vieja con `?chat=`, una conversación inválida o una consulta de más. */
export function foxyDestino(pathname: string, search: string): string | null {
  const ruta = rutaFoxy(pathname);
  if (ruta && !search) return null;
  if (ruta?.chat) return foxyHref(ruta.chat);
  return foxyHref(foxyThreadId(search));
}

/** El origen «Foxy» de una actividad: `volver=<dirección de Foxy codificada>`, sólo en esa forma exacta. */
export function volverFoxyConsulta(chat?: string | null): string {
  return new URLSearchParams({ volver: foxyHref(chat) }).toString();
}

/** La dirección de Foxy a la que vuelve una consulta `volver=…`, o `null` si no es exactamente la forma canónica. */
export function volverFoxyDe(consulta: string): string | null {
  const valor = new URLSearchParams(consulta).get('volver');
  const ruta = valor ? rutaFoxy(valor) : null;
  return ruta && consulta === volverFoxyConsulta(ruta.chat) && valor === foxyHref(ruta.chat) ? valor : null;
}
