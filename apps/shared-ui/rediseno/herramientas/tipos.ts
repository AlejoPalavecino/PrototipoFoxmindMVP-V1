import type { IconKey } from '../../foxmind-assets.ts';
import type { FoxyDibujoId } from './dibujo.tsx';

// Lo que comparten las ventanas de herramientas de Foxy docente y de Mi estudio.

/** El color de cada herramienta: lo definen los `[data-tono]` de herramientas.css. */
export type FoxyTono = 'lago' | 'sol' | 'cielo' | 'violeta' | 'naranja' | 'pino' | 'corteza' | 'brasa';
export type OpcionFoxy = readonly [valor: string, label: string, desc?: string];
export type CampoFoxy = { k: string; rotulo: string; opcional?: boolean } & (
  | { tipo: 'una'; ops: readonly OpcionFoxy[]; falta?: string; /** La primera opción ocupa todo el ancho: decide Foxy. */ primero?: boolean }
  | { tipo: 'varias'; ops: readonly OpcionFoxy[]; falta?: string; primero?: undefined }
  | { tipo: 'num'; min: number; max: number; paso?: number; ayuda?: string }
  | { tipo: 'minutos'; min: number; max: number; atajos: readonly number[]; reparto?: boolean }
  | { tipo: 'nota'; ejemplo: string; falta?: string; /** Textos que se copian al campo con un toque. */ ideas?: readonly string[]; /** Cuántos caracteres entran. */ maximo?: number });

/** Una herramienta como se ve en la bienvenida y en el menú Herramientas. */
export type HerramientaItem<Id extends string = string> = { value: Id; label: string; hint: string; icon: IconKey; tono: FoxyTono; dibujo: FoxyDibujoId };
export type GrupoHerramientas<Id extends string = string> = { id: string; label: string; items: readonly HerramientaItem<Id>[] };

/** Lo que falta completar: en qué campo y qué decir. */
export type FaltaCampo = { campo: string; texto: string };
