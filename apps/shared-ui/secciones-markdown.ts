export type SeccionMarkdown = { heading: string; body: string; depth: number };

/** Parte un Markdown por sus títulos (`#` a `####`). Lo que va antes del primero queda en una sección sin título. */
export function seccionesMarkdown(markdown: string): SeccionMarkdown[] {
  const secciones: SeccionMarkdown[] = [{ heading: '', body: '', depth: 0 }];
  for (const linea of markdown.replace(/\r\n?/gu, '\n').split('\n')) {
    const titulo = /^(#{1,4})\s+(.+)$/u.exec(linea);
    if (titulo) secciones.push({ heading: titulo[2]!, body: '', depth: titulo[1]!.length });
    else secciones[secciones.length - 1]!.body += linea + '\n';
  }
  return secciones.map(seccion => ({ ...seccion, body: seccion.body.trim() }));
}
