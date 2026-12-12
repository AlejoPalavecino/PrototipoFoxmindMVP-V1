import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import type { Material } from '../../../../../../src/core/contracts/materials.ts';
import type { Opcion } from '../../../../../shared-ui/rediseno/index.ts';

/**
 * La biblioteca con el rediseño (odd/tasks/rediseno-aulas.md, parte 5d.2): reglas puras, sin pantalla.
 * La búsqueda y el filtro son los de la biblioteca anterior (MaterialCatalog), más los temas relacionados (AU-5).
 */

export const usoMaterial = { STUDY: 'Material de estudio', RECOMMENDED: 'Recomendado', COMPLEMENTARY: 'Material complementario' } as const;

const normalizar = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es-AR');

type Lugar = { unidad?: Detail['units'][number]; tema?: Detail['units'][number]['topics'][number] };

/** La unidad y el tema de origen de un material, si siguen en el plan. */
export function lugarDe(material: Pick<Material, 'unitId' | 'topicId'>, room: Pick<Detail, 'units'>): Lugar {
  const unidad = room.units.find(item => item.id === material.unitId);
  return { unidad, tema: unidad?.topics.find(item => item.id === material.topicId) };
}

/** «Unidad · Tema», «Unidad» o «Sin unidad ni tema», como en la biblioteca anterior. */
export function textoLugar(material: Pick<Material, 'unitId' | 'topicId'>, room: Pick<Detail, 'units'>) {
  const { unidad, tema } = lugarDe(material, room);
  return unidad ? `${unidad.name}${tema ? ` · ${tema.name}` : ''}` : 'Sin unidad ni tema';
}

/** Los temas relacionados que siguen en el plan, en su orden, con su unidad para leerlos. */
export function temasRelacionados(material: Pick<Material, 'relatedTopicIds'>, room: Pick<Detail, 'units'>) {
  const ids = new Set(material.relatedTopicIds ?? []);
  return room.units.flatMap((unidad, u) => unidad.topics.filter(tema => tema.id && ids.has(tema.id))
    .map(tema => ({ id: tema.id!, nombre: tema.name, unidad: `Unidad ${u + 1} · ${unidad.name}` })));
}

/** Las opciones del filtro: todos, sin ubicación, cada unidad y cada tema (debajo de su unidad). */
export function opcionesUbicacion(room: Pick<Detail, 'units'>): Opcion[] {
  return [{ value: 'all', label: 'Todos los materiales' }, { value: 'none', label: 'Sin unidad ni tema' },
    ...room.units.flatMap((unidad, u) => [
      ...(unidad.id ? [{ value: unidad.id, label: unidad.name, sub: `Unidad ${u + 1}` }] : []),
      ...unidad.topics.filter(tema => tema.id).map(tema => ({ value: tema.id!, label: tema.name, sub: `Tema de la unidad ${u + 1}` })),
    ])];
}

/**
 * Lo que se ve: sin las versiones reemplazadas, en la ubicación elegida y con la búsqueda en título, tipo, descripción, uso,
 * unidad y tema. Un material también aparece en el filtro de un tema relacionado o de su unidad.
 */
export function filtrarBiblioteca(materials: readonly Material[], room: Pick<Detail, 'units'>, busqueda: string, ubicacion: string) {
  const buscada = normalizar(busqueda.trim());
  const unidadDeTema = new Map(room.units.flatMap(unidad => unidad.topics.map(tema => [tema.id, unidad.id] as const)));
  return materials.filter(material => !material.supersededBy).filter(material => {
    const { unidad, tema } = lugarDe(material, room);
    const relacionados = material.relatedTopicIds ?? [];
    const enLugar = ubicacion === 'all' || ubicacion === material.unitId || ubicacion === material.topicId
      || (ubicacion === 'none' && !material.unitId && !material.topicId)
      || relacionados.includes(ubicacion) || relacionados.some(id => unidadDeTema.get(id) === ubicacion);
    if (!enLugar) return false;
    const tipo = material.contentKind === 'TEXT' ? ['Texto', 'Lectura'] : [material.extension, material.fileName];
    return normalizar([material.title, ...tipo, material.description, material.resourceUse && usoMaterial[material.resourceUse],
      unidad?.name, tema?.name].filter(Boolean).join(' ')).includes(buscada);
  });
}

/** La etiqueta corta del tipo, como en la fila anterior. */
export const tipoMaterial = (material: Pick<Material, 'contentKind' | 'extension'>) =>
  material.contentKind === 'TEXT' ? 'TXT' : (material.extension?.toUpperCase() || 'DOC');

/** Para relacionar: los temas del plan menos el de origen, agrupados por unidad, con la búsqueda aplicada. */
export function temasParaRelacionar(room: Pick<Detail, 'units'>, origen: string | null, busqueda: string) {
  const buscada = normalizar(busqueda.trim());
  return room.units.map((unidad, u) => ({ id: unidad.id ?? `u${u}`, nombre: `Unidad ${u + 1} · ${unidad.name}`,
    temas: unidad.topics.filter(tema => tema.id && tema.id !== origen
      && (!buscada || normalizar(`${tema.name} ${unidad.name}`).includes(buscada))).map(tema => ({ id: tema.id!, nombre: tema.name })) }))
    .filter(grupo => grupo.temas.length);
}
