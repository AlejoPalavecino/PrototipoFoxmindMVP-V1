import type { Oracion } from './pagina.ts';
import { vocesDelDispositivo } from './voces.ts';

export type EstadoLector = {
  /** Quién está leyendo: hay una sola lectura a la vez en toda la aplicación. */ readonly quien: string | null;
  readonly fase: 'quieta' | 'leyendo' | 'pausada';
  readonly indice: number; readonly total: number;
  /** Las voces en español instaladas en el dispositivo; sin ninguna, no se ofrece leer. */ readonly voces: readonly SpeechSynthesisVoice[];
  readonly voz: SpeechSynthesisVoice | null;
  /** A quién no se le pudo leer. */ readonly fallo: string | null;
};
export type EntornoLector = {
  sintesis: () => SpeechSynthesis | null;
  frase: (texto: string) => SpeechSynthesisUtterance;
  /** Marca la oración que suena y la acompaña en la pantalla; `null` quita la marca. */ mostrar: (oracion: Oracion | null) => void;
  vozGuardada: () => string | null;
  guardarVoz: (id: string) => void;
};
export const LECTOR_QUIETO: EstadoLector = Object.freeze({ quien: null, fase: 'quieta', indice: 0, total: 0, voces: [], voz: null, fallo: null });

/** El que lee. No conoce React ni la cuenta: recibe las oraciones, la velocidad y el navegador. */
export function crearLector(entorno: EntornoLector) {
  let estado = LECTOR_QUIETO, oraciones: readonly Oracion[] = [], velocidad = 1, alTerminar: (() => void) | undefined;
  // Cada frase lleva su turno: lo que avise una anterior, ya cancelada, no cuenta. La frase se guarda porque Chrome suelta
  // la que nadie retiene y nunca avisa que terminó.
  let turno = 0, sonando: SpeechSynthesisUtterance | null = null, escuchando = false;
  const oyentes = new Set<() => void>();
  const publicar = (cambio: Partial<EstadoLector>) => { estado = { ...estado, ...cambio }; for (const oyente of oyentes) oyente(); };

  function callar() {
    turno += 1; sonando = null;
    const sintesis = entorno.sintesis();
    if (sintesis && (sintesis.speaking || sintesis.pending)) sintesis.cancel();
  }
  function terminar(fallo: string | null = null) {
    if (!estado.quien) return;
    callar(); entorno.mostrar(null);
    // Antes de que el reproductor vuelva a ser un botón: quien lo dibuja decide dónde queda el foco.
    alTerminar?.();
    oraciones = []; alTerminar = undefined;
    publicar({ quien: null, fase: 'quieta', indice: 0, total: 0, fallo });
  }
  function decir() {
    const sintesis = entorno.sintesis(), oracion = oraciones[estado.indice], { voz } = estado;
    if (!oracion) return terminar();
    // Sin una voz del dispositivo no se habla: el navegador elegiría una por su cuenta.
    if (!sintesis || !voz) return terminar(estado.quien);
    callar();
    const mio = turno, frase = entorno.frase(oracion.texto);
    frase.voice = voz; frase.lang = voz.lang; frase.rate = velocidad;
    frase.onend = () => { if (turno !== mio) return; publicar({ indice: estado.indice + 1 }); decir(); };
    frase.onerror = () => { if (turno === mio) terminar(estado.quien); };
    sonando = frase;
    entorno.mostrar(oracion);
    sintesis.speak(sonando);
  }
  function revisarVoces() {
    const voces = vocesDelDispositivo(entorno.sintesis()?.getVoices() ?? []), guardada = entorno.vozGuardada();
    const voz = voces.find(({ voiceURI }) => voiceURI === guardada) ?? voces[0] ?? null;
    const iguales = voces.length === estado.voces.length && voces.every((otra, i) => otra.voiceURI === estado.voces[i]!.voiceURI);
    if (iguales && voz?.voiceURI === estado.voz?.voiceURI) return;
    if (!voz) terminar();
    publicar({ voces, voz });
  }
  function escucharVoces() {
    const sintesis = entorno.sintesis();
    if (escuchando || !sintesis) return;
    escuchando = true;
    // Los navegadores cargan las voces después de la página y avisan. Safari viejo no tiene addEventListener acá.
    if (typeof sintesis.addEventListener === 'function') sintesis.addEventListener('voiceschanged', revisarVoces); else sintesis.onvoiceschanged = revisarVoces;
    revisarVoces();
  }

  return {
    leer: () => estado,
    suscribir(oyente: () => void) { oyentes.add(oyente); escucharVoces(); return () => { oyentes.delete(oyente); }; },
    revisarVoces,
    empezar(quien: string, nuevas: readonly Oracion[], termino?: () => void) {
      terminar();
      if (!nuevas.length || !estado.voz) return;
      oraciones = nuevas; alTerminar = termino;
      publicar({ quien, fase: 'leyendo', indice: 0, total: nuevas.length, fallo: null });
      decir();
    },
    pausar() { if (estado.fase === 'leyendo') { callar(); publicar({ fase: 'pausada' }); } },
    seguir() { if (estado.fase === 'pausada') { entorno.mostrar(null); publicar({ fase: 'leyendo' }); decir(); } },
    /** Con `quien`, sólo si es suya: una pantalla que se cierra no corta lo que lee otra. */
    detener(quien?: string) { if (!quien || quien === estado.quien) terminar(); },
    velocidad(nueva: number) { if (velocidad === nueva) return; velocidad = nueva; if (estado.fase === 'leyendo') decir(); },
    elegirVoz(id: string) {
      const voz = estado.voces.find(({ voiceURI }) => voiceURI === id);
      if (!voz) return;
      entorno.guardarVoz(id); publicar({ voz });
      if (estado.fase === 'leyendo') decir();
    },
  };
}
export type Lector = ReturnType<typeof crearLector>;
