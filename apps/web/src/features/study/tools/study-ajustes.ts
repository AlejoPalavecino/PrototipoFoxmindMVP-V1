import type { ValoresHerramienta } from '../../../../../shared-ui/rediseno/index.ts';
import type { StudyGenerationInput } from '../model/study-generation.ts';
import { esVentanaEstudio, lista, nombreEsquema, pedidoEstudio, valoresDelPedido, type StudyVentanaId } from './study-ventanas.ts';

type Cambio = readonly [texto: string, cambio: Record<string, ValoresHerramienta[string]>];
const formas = ['CONCEPT_MAP', 'PROCESS', 'COMPARISON', 'CAUSE_EFFECT'] as const;
const estilos = [['dibujo', 'Como dibujo'], ['pizarron', 'En el pizarrón'], ['cuaderno', 'En el cuaderno']] as const;

function cambios(id: StudyVentanaId, v: ValoresHerramienta, forma?: string): Cambio[] {
  const trae = lista(v.trae), tipo = v.tipo === 'AUTO' ? forma ?? 'AUTO' : v.tipo;
  if (id === 'EXPLANATION') return [
    ...([['EXAMPLE', 'Con un ejemplo'], ['STEPS', 'Paso a paso'], ['ANALOGY', 'Con una analogía']] as const).filter(([como]) => como !== v.como).map(([como, texto]): Cambio => [texto, { como }]),
    ...(v.venis === 'hondo' ? [] : [['Con un caso más difícil', { venis: 'hondo' }] as const])];
  if (id === 'NOTE') return [v.extension === '2' ? ['Más corto', { extension: '1' }] : ['Más completo', { extension: '2' }],
    ...(trae.includes('glosario') ? [] : [['Sumá las palabras del tema', { trae: [...trae, 'glosario'] }] as const]),
    ...(trae.includes('preguntas') ? [] : [['Sumá preguntas', { trae: [...trae, 'preguntas'] }] as const])];
  if (id === 'OUTLINE') return formas.filter(opcion => opcion !== tipo).slice(0, 3).map(opcion => [`Como ${nombreEsquema(opcion).toLocaleLowerCase('es')}`, { tipo: opcion }]);
  return id === 'IMAGE' ? estilos.filter(([estilo]) => estilo !== v.estilo).map(([estilo, texto]) => [texto, { estilo }]) : [];
}

/** Los ajustes de un toque debajo de una creación: el mismo pedido, con sus temas y materiales, y un solo cambio. Cada uno es un pedido nuevo. */
export function ajustesEstudio(pedido: StudyGenerationInput, temas: readonly { id: string; title: string }[], forma?: string): { texto: string; pedido: StudyGenerationInput }[] {
  const { kind } = pedido;
  if (!esVentanaEstudio(kind)) return [];
  const valores = valoresDelPedido(kind, pedido);
  return cambios(kind, valores, forma).map(([texto, cambio]) => ({ texto, pedido: pedidoEstudio(kind, { ...valores, ...cambio }, temas, pedido.sourceIds) }));
}
