import type { ValoresHerramienta } from '../chat-herramienta';

// El tiempo de una clase repartido en inicio, desarrollo y cierre.

/** Los minutos de cada momento, en pasos de 5 y con 5 como mínimo; el desarrollo se queda con lo que sobra. */
export function repartoInicial(dur: number, momento: string): number[] {
  const [a, c] = ({ presentar: [.2, .15], practicar: [.12, .18], repasar: [.15, .2], cerrar: [.15, .3] } as Record<string, number[]>)[momento] ?? [.2, .15];
  const cinco = (parte: number) => Math.max(5, Math.round(dur * parte / 5) * 5);
  return [cinco(a), dur - cinco(a) - cinco(c), cinco(c)];
}
/** El reparto elegido, si todavía suma lo que dura la clase. */
export function repartoDe(v: ValoresHerramienta): number[] {
  const elegido = Array.isArray(v.reparto) ? v.reparto.map(Number) : [], dur = Number(v.dur) || 0;
  return elegido.length === 3 && elegido.reduce((a, b) => a + b, 0) === dur ? elegido : repartoInicial(dur, typeof v.momento === 'string' ? v.momento.trim() : '');
}
