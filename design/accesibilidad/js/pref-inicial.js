/* Preferencias de accesibilidad: se leen y se aplican antes de dibujar, para que la página no parpadee.
   Usa los mismos nombres que la aplicación (src/core/domain/identity/accessibility-preferences.ts y
   apps/web/src/application/server/accessibility-script.ts): la clave del navegador, las preferencias, sus valores y los
   atributos data-fm-* de <html>. En la maqueta sólo existe la copia del navegador; en la aplicación, además, la cuenta.
   Una diferencia: acá «Automático» de contraste lo resuelve este script mirando el sistema y pone data-fm-contrast="high". */
(() => {
  const CLAVE = 'foxmind.accessibility', CLAVE_VOZ = 'foxmind.reading-rate';
  const CATALOGO = {
    textSize: ['100', '115', '130', '150'],
    contrast: ['auto', 'normal', 'high'],
    font: ['default', 'legible', 'dyslexia'],
    spacing: ['normal', 'wide'],
    motion: ['auto', 'reduced'],
  };
  const VELOCIDADES = ['0.75', '1', '1.25', '1.5'];
  const ATRIBUTO = { textSize: 'data-fm-text-size', contrast: 'data-fm-contrast', font: 'data-fm-font', spacing: 'data-fm-spacing', motion: 'data-fm-motion' };
  const fabrica = () => Object.fromEntries(Object.entries(CATALOGO).map(([k, v]) => [k, v[0]]));
  /* Un valor que no está en el catálogo se descarta: nunca llega a un atributo algo que no se conoce. */
  const limpiar = (crudo) => {
    const p = fabrica();
    if (crudo && typeof crudo === 'object') for (const k of Object.keys(CATALOGO)) if (CATALOGO[k].includes(crudo[k])) p[k] = crudo[k];
    return p;
  };
  const guardado = (clave) => { try { return localStorage.getItem(clave); } catch { return null; } };
  const leer = () => { try { return limpiar(JSON.parse(guardado(CLAVE) || 'null')); } catch { return fabrica(); } };
  const consulta = (q) => { try { return matchMedia(q).matches; } catch { return false; } };
  const aplicar = (p) => {
    const h = document.documentElement;
    for (const k of Object.keys(CATALOGO)) {
      let v = p[k] === CATALOGO[k][0] ? null : p[k];
      if (k === 'contrast' && p[k] === 'auto' && consulta('(prefers-contrast: more)')) v = 'high';
      if (v) h.setAttribute(ATRIBUTO[k], v); else h.removeAttribute(ATRIBUTO[k]);
    }
  };
  let actual = leer();
  let velocidad = VELOCIDADES.includes(guardado(CLAVE_VOZ)) ? guardado(CLAVE_VOZ) : '1';
  aplicar(actual);
  try { matchMedia('(prefers-contrast: more)').addEventListener('change', () => aplicar(actual)); } catch { /* navegador sin esa consulta */ }
  const escribir = (clave, valor) => { try { if (valor === null) localStorage.removeItem(clave); else localStorage.setItem(clave, valor); } catch { /* sin almacenamiento */ } };
  window.FMAcc = {
    CATALOGO, VELOCIDADES,
    leer: () => ({ ...actual }),
    cambiar(clave, valor) { actual = limpiar({ ...actual, [clave]: valor }); escribir(CLAVE, JSON.stringify(actual)); aplicar(actual); return { ...actual }; },
    restablecer() { actual = fabrica(); velocidad = '1'; escribir(CLAVE, null); escribir(CLAVE_VOZ, null); aplicar(actual); return { ...actual }; },
    deFabrica: () => Object.keys(CATALOGO).every((k) => actual[k] === CATALOGO[k][0]) && velocidad === '1',
    velocidad: () => velocidad,
    cambiarVelocidad(v) { if (VELOCIDADES.includes(v)) { velocidad = v; escribir(CLAVE_VOZ, v); } return velocidad; },
    sistema: () => ({ contraste: consulta('(prefers-contrast: more)'), movimiento: consulta('(prefers-reduced-motion: reduce)') }),
  };
})();
