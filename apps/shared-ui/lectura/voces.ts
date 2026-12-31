/** Lo que se usa de una voz del navegador. */
export type Voz = Pick<SpeechSynthesisVoice, 'voiceURI' | 'name' | 'lang' | 'localService'>;

/** La voz elegida es de este dispositivo, no de la cuenta: en otro puede no estar. */
export const CLAVE_VOZ = 'foxmind.voice';
const ORDEN = ['es-ar', 'es-419', 'es-us', 'es-mx', 'es-uy', 'es-cl', 'es-es'];
const idioma = (voz: Voz) => voz.lang.replace('_', '-').toLowerCase();

/**
 * Sólo voces en español que el navegador declara instaladas en el dispositivo: las demás mandan el texto a un servidor para
 * convertirlo, y lo que lee una persona en FoxMind no sale de su equipo. Primero, las más cercanas al español de acá.
 */
export function vocesDelDispositivo<Tipo extends Voz>(voces: readonly Tipo[]): Tipo[] {
  const puesto = (voz: Voz) => { const lugar = ORDEN.indexOf(idioma(voz)); return lugar < 0 ? ORDEN.length : lugar; };
  return voces.filter(voz => voz.localService === true && /^es(?:-|$)/u.test(idioma(voz))).sort((a, b) => puesto(a) - puesto(b));
}

/** «Mónica · España»: el nombre solo no dice qué español habla. */
export function nombreVoz(voz: Voz): string {
  const region = idioma(voz).split('-')[1]?.toUpperCase();
  if (!region || /\(.+\)/u.test(voz.name)) return voz.name;
  try { return `${voz.name} · ${new Intl.DisplayNames('es', { type: 'region' }).of(region)}`; } catch { return voz.name; }
}
