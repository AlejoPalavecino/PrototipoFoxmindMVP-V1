import { useId, useState } from 'react';
import { CampoCaja, CampoFoxyControl, FoxyCapa, useVentanaPartes } from '../../../../../shared-ui/rediseno/herramientas/index.ts';
import { ListaTemas, plural, type SaldoVentana, type ValoresHerramienta } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxyFuentesVentana, type FuentesVentana } from './foxy-fuentes-ventana';
import { FoxyPrevia } from './foxy-previa';
import { faltasVentana, foxyVentanas, pedidoVentana, resumenVentana, temasElegidos, valoresIniciales, type FoxyVentanaId } from './foxy-ventanas';
import { opcionesTemas, type TemaPlan } from './temas-plan';

const sinFuentes: FuentesVentana = { conAula: false, materiales: [], adjuntos: [] };
/** Qué lee Foxy: toda el aula, o los materiales elegidos uno por uno. */
export type FuentesPedido = 'AULA' | string[];

/**
 * Una herramienta de Foxy, tomada de la ventana de design/foxy-herramientas: el tema, las fuentes y lo propio de la herramienta, con
 * «Así va a quedar» al lado. Arma el pedido (FX-1) y lo entrega con los temas del plan y las fuentes. Si el envío falla, sigue abierta.
 */
export function FoxyVentana({ id, contexto, temas, fuentes = sinFuentes, pedidoInicial = '', temaIdsIniciales, fuentesIniciales, ocupado = false, error, saldo, onPreparar, onClose }: {
  id: FoxyVentanaId;
  /** Para quién es: el aula o el contexto general. */
  contexto: string;
  /** Temas del plan; sin plan, el tema se escribe. */
  temas: readonly TemaPlan[];
  fuentes?: FuentesVentana;
  /** «Volver a preparar»: el pedido anterior, sus temas y sus fuentes. */
  pedidoInicial?: string; temaIdsIniciales?: readonly string[]; fuentesIniciales?: readonly string[];
  ocupado?: boolean; error?: string | null; saldo?: SaldoVentana | null;
  onPreparar: (pedido: string, temaIds: string[], fuentes?: FuentesPedido) => Promise<boolean>; onClose: () => void;
}) {
  const ventana = foxyVentanas[id], name = useId();
  const [plan, setPlan] = useState(temas);
  // Sumar un archivo crea la conversación: mientras se vuelve a leer el aula, los temas ya vistos siguen a la vista.
  if (temas.length && temas !== plan) setPlan(temas);
  const [valores, setValores] = useState<ValoresHerramienta>(() => valoresIniciales(id, pedidoInicial, temaIdsIniciales ?? [], temas.length > 0));
  const [elegidas, setElegidas] = useState<readonly string[] | null>(() => fuentesIniciales ?? null);
  const conPlan = Array.isArray(valores.temas);
  const nombres = (ids: readonly string[]) => plan.filter(tema => ids.includes(tema.id)).map(tema => tema.name);
  const elegidos = conPlan ? nombres(temasElegidos(valores)) : [String(valores.temas).trim()].filter(Boolean);
  const base = ventana.baseUnica ? [...fuentes.materiales, ...fuentes.adjuntos].find(item => item.id === elegidas?.[0]) : undefined;
  const leidas = elegidas?.filter(item => !fuentes.adjuntos.some(adjunto => adjunto.id === item)) ?? [];
  const cuantas = leidas.length + fuentes.adjuntos.length;
  const fuentesTexto = ventana.baseUnica ? base?.titulo ?? 'Falta elegir el material' : fuentes.conAula && !elegidas ? 'Toda el aula'
    : cuantas ? plural(cuantas, 'material', 'materiales') : fuentes.conAula ? 'Falta elegirlas' : 'Lo que sabe Foxy';
  const partes = [
    { titulo: 'Tema', resumen: elegidos.length > 1 ? `${elegidos.length} temas` : elegidos[0] ?? 'Falta elegirlo' },
    { titulo: 'Fuentes', resumen: fuentesTexto }, { titulo: ventana.parte, resumen: resumenVentana(id, valores) },
  ];
  function faltas() {
    const lista = faltasVentana(id, valores);
    if (ventana.baseUnica && !base) lista.push({ campo: 'fuentes', texto: 'Elegí el material que querés adaptar o sumá un archivo.' });
    if (!ventana.baseUnica && fuentes.conAula && elegidas && !cuantas) lista.push({ campo: 'fuentes', texto: 'Elegí al menos un material, o dejá toda el aula.' });
    return lista;
  }
  const v = useVentanaPartes({ partes: 3, parteDe: campo => (campo === 'temas' ? 0 : campo === 'fuentes' ? 1 : 2), faltas, ok: ventana.ok, saldo, ocupado, error, onClose,
    onEnviar: () => onPreparar(pedidoVentana(id, valores, nombres, base?.titulo), [...temasElegidos(valores)], !fuentes.conAula ? undefined : elegidas ? leidas : 'AULA') });
  const { parte, faltaDe } = v;
  const cambiar = (cambio: Record<string, ValoresHerramienta[string]>) => { setValores(actual => ({ ...actual, ...cambio })); v.cambio(...Object.keys(cambio)); };
  const apoyo = ventana.baseUnica ? base ? `Parte de «${base.titulo}».` : 'Elegí de qué material partir.'
    : fuentes.conAula && !elegidas ? 'Se apoya en el plan, los materiales y las actividades del aula.'
      : cuantas ? `Se apoya en ${plural(cuantas, 'material', 'materiales')}.` : fuentes.conAula ? 'Elegí en qué se apoya.' : 'Se apoya en lo que sabe Foxy.';
  const campos = (lista: typeof ventana.como) => lista.map(campo =>
    <CampoFoxyControl key={campo.k} campo={campo} valores={valores} name={name} falta={faltaDe(campo.k)} onCambio={cambiar} />);
  return <FoxyCapa titulo={ventana.nombre} sub={contexto} icono={ventana.icono} tono={ventana.tono} partes={partes} parte={parte} onParte={n => v.irA(n)}
    mesaTitulo="Así va a quedar" mesa={<FoxyPrevia id={id} valores={valores} titulo={elegidos.join(', ')} apoyo={apoyo} />} pie={v.pie} bloqueada={v.trabado} onClose={onClose}>
    <div ref={v.marco} className="fmr-foxy-vc">
      {v.avisos}
      {parte === 0 && <>
        <CampoCaja k="temas" rotulo="Sobre qué tema" falta={faltaDe('temas')}>
          {conPlan ? <ListaTemas nombre="Temas del plan" temas={opcionesTemas(plan)} elegidos={temasElegidos(valores)} maximo={100} onCambio={ids => cambiar({ temas: ids })} />
            : <input className="fmr-entrada" aria-label="Sobre qué tema" maxLength={200} value={String(valores.temas)} placeholder="Ej.: ecuaciones con paréntesis"
              onChange={event => cambiar({ temas: event.target.value })} />}
        </CampoCaja>
        {campos(ventana.quien)}
      </>}
      {parte === 1 && <FoxyFuentesVentana {...fuentes} unica={ventana.baseUnica} name={name} temas={temasElegidos(valores)} elegidas={elegidas} falta={faltaDe('fuentes')}
        onElegir={ids => { setElegidas(ids); v.cambio('fuentes'); }} />}
      {parte === 2 && campos(ventana.como)}
    </div>
  </FoxyCapa>;
}
