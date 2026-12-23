import { useState } from 'react';
import type { FoxyVisualKind } from '../../../../../../src/core/domain/foxy/visual.ts';
import { diagramBriefOf, diagramRequestHints, diagramRequestLabels, diagramRequestLine, diagramRequestOf,
  type FoxyDiagramRequest } from '../../../../../../src/core/domain/foxy/diagram-catalog.ts';
import { VentanaHerramienta, type EtapaHerramienta, type SaldoVentana, type ValoresHerramienta } from '../../../../../shared-ui/rediseno/index.ts';
import { nombreVisual } from '../tools/foxy-tool-groups';
import { opcionesTemas, type TemaPlan } from '../tools/temas-plan';
import { separarPedido, unirPedido, validaVentana } from '../tools/foxy-ventanas';

export type PedidoVisual = { kind: FoxyVisualKind; prompt: string };
type Props = {
  capabilities: Record<FoxyVisualKind, boolean>;
  topics?: TemaPlan[];
  /** «Volver a preparar» y la selección del chat; sin elegir, entran todos los temas del plan. */
  initialTopicIds?: string[];
  contextName?: string;
  materialCount?: number;
  kind: FoxyVisualKind;
  prompt: string;
  busy: boolean;
  error: string | null;
  /** Una solicitud sin confirmar: el botón la repite tal cual, sin crear otra. */
  pending?: unknown;
  actions: { start(topicIds: string[] | undefined, pedido: PedidoVisual): void; retry?(): void };
  saldo?: SaldoVentana | null;
  onClose(): void;
};

const formatos: Record<FoxyVisualKind, { label: string; desc: string }> = {
  DIAGRAM: { label: 'Esquema', desc: 'Para explorar y ponerse a prueba' },
  IMAGE: { label: 'Imagen de ejemplo', desc: 'Una ilustración que acompaña la explicación' },
};
const texto = (valor: ValoresHerramienta[string] | undefined) => (typeof valor === 'string' ? valor : '');
const esImagen = (valores: ValoresHerramienta) => valores.como === 'IMAGE';

const nombreDe = (capabilities: Props['capabilities']) => nombreVisual({ diagram: capabilities.DIAGRAM, image: capabilities.IMAGE });

/** Los campos de la maqueta. Sólo se ofrecen los formatos que el servidor tiene disponibles. */
function etapasVisual(capabilities: Props['capabilities']): readonly EtapaHerramienta[] {
  const disponibles = (['DIAGRAM', 'IMAGE'] as const).filter(kind => capabilities[kind]);
  return [{ titulo: nombreDe(capabilities), campos: [
    { k: 'temas', tipo: 'temas', rotulo: 'Temas que querés incluir' },
    // Con un solo formato no hay nada que elegir.
    { k: 'como', tipo: 'op', si: () => disponibles.length > 1, ancho: true, rotulo: '¿Cómo querés mostrarlo?', opciones: disponibles.map(kind => ({ valor: kind, ...formatos[kind] })) },
    { k: 'tipo', tipo: 'op', ancho: true, si: valores => !esImagen(valores), rotulo: 'Tipo de esquema',
      opciones: (Object.keys(diagramRequestLabels) as FoxyDiagramRequest[]).map(tipo => ({ valor: tipo, label: diagramRequestLabels[tipo], desc: diagramRequestHints[tipo] })) },
    { k: 'nota', tipo: 'texto', ancho: true, opcional: true, si: esImagen, rotulo: '¿Qué tiene que mostrar la imagen?', ejemplo: 'Ej.: una balanza con la ecuación en los platillos' },
    { k: 'nota', tipo: 'texto', ancho: true, opcional: true, si: valores => !esImagen(valores), rotulo: 'Algo que quieras que tenga', ejemplo: 'Ej.: un ejemplo cotidiano en cada paso' },
  ] }];
}

/** «Imágenes y esquemas» en la ventana de herramienta del chat común. El tipo de esquema viaja en la primera línea del pedido (F4). */
export function FoxyVisualWorkspace({ capabilities, topics = [], initialTopicIds, contextName, materialCount = 0, kind, prompt, busy, error, pending, saldo, actions, onClose }: Props) {
  const conPlan = topics.length > 0;
  const [inicial] = useState<ValoresHerramienta>(() => {
    const { temas, nota } = separarPedido(diagramBriefOf(prompt));
    return { temas: conPlan ? initialTopicIds ?? topics.map(tema => tema.id) : temas, nota, tipo: diagramRequestOf(prompt),
      como: capabilities[kind] ? kind : capabilities.DIAGRAM ? 'DIAGRAM' : capabilities.IMAGE ? 'IMAGE' : '' };
  });
  function enviar(valores: ValoresHerramienta) {
    if (busy) return;
    if (pending) { actions.retry?.(); return; }
    const elegido = texto(valores.como) as FoxyVisualKind;
    if (!capabilities[elegido]) return;
    const cuerpo = unirPedido(valores, ids => topics.filter(tema => ids.includes(tema.id)).map(tema => tema.name));
    actions.start(conPlan ? [...(valores.temas as readonly string[])] : undefined,
      { kind: elegido, prompt: elegido === 'DIAGRAM' ? diagramRequestLine(texto(valores.tipo) as FoxyDiagramRequest, cuerpo) : cuerpo });
  }
  const ninguno = !capabilities.DIAGRAM && !capabilities.IMAGE;
  return <VentanaHerramienta nombre={nombreDe(capabilities)} sub="Una explicación que se pueda ver, explorar y proyectar." etapas={etapasVisual(capabilities)}
    ok={pending ? 'Reintentar solicitud' : 'Preparar propuesta'} inicial={inicial} valida={validaVentana}
    contexto={`Foxy trabaja con ${contextName ?? 'Ideas generales · tu biblioteca'} · ${materialCount} ${materialCount === 1 ? 'fuente' : 'fuentes'}`}
    temas={opcionesTemas(topics)} ocupado={busy} saldo={pending ? null : saldo}
    error={error ?? (ninguno ? 'Las imágenes y los esquemas no están disponibles en este momento.' : null)} onEnviar={enviar} onClose={onClose} />;
}
