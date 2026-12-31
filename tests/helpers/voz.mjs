// Una voz simulada para «Escuchar» (odd/tasks/accesibilidad.md, etapa 3): anota qué se dijo, con qué voz y a qué velocidad,
// y termina cada frase cuando la prueba lo pide. No reemplaza oír una voz real en cada navegador y dispositivo.
export const VOCES = [
  { voiceURI: 'remota', name: 'Google español', lang: 'es-AR', localService: false, default: true },
  { voiceURI: 'ingles', name: 'Samantha', lang: 'en-US', localService: true, default: false },
  { voiceURI: 'espana', name: 'Mónica', lang: 'es-ES', localService: true, default: false },
  { voiceURI: 'mexico', name: 'Paulina', lang: 'es-MX', localService: true, default: false },
];

/** Para `addInitScript`: reemplaza el sintetizador del navegador antes de que cargue la página. `window.voz` es el control. */
export function simularVoz(voces) {
  const voz = window.voz = { voces, dichas: [], actual: null, cortes: 0 };
  class Frase { constructor(text) { this.text = text; this.rate = 1; } }
  const sintesis = Object.assign(new EventTarget(), {
    get speaking() { return Boolean(voz.actual); }, pending: false, paused: false,
    getVoices: () => voz.voces,
    speak(frase) { voz.actual = frase; voz.dichas.push({ texto: frase.text, voz: frase.voice?.voiceURI ?? null, idioma: frase.lang, velocidad: frase.rate }); },
    cancel() { const cortada = voz.actual; voz.actual = null; voz.cortes++; setTimeout(() => cortada?.onerror?.({ error: 'interrupted' })); },
  });
  Object.defineProperty(sintesis, 'speaking', { get: () => Boolean(voz.actual) });
  voz.terminar = () => { const frase = voz.actual; voz.actual = null; frase?.onend?.({}); };
  voz.fallar = () => { const frase = voz.actual; voz.actual = null; frase?.onerror?.({ error: 'synthesis-failed' }); };
  voz.marcada = () => [...(CSS.highlights.get('fmr-oracion') ?? [])].map(String).join('') || document.querySelector('[data-sonando]')?.tagName || null;
  Object.defineProperty(window, 'speechSynthesis', { value: sintesis, configurable: true });
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Frase, configurable: true });
}
/** Deja que lea todo y devuelve lo que dijo. */
export const oirTodo = page => page.evaluate(async () => {
  for (let i = 0; i < 300 && window.voz.actual; i++) { window.voz.terminar(); await new Promise(resolve => setTimeout(resolve)); }
  return window.voz.dichas.splice(0).map(({ texto }) => texto);
});
