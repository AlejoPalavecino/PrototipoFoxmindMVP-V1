import { useId, useRef, useState } from 'react';
import { Boton, ListaTemas, Nota, diaRenovacion, plural, porcentajeUsado, type SaldoVentana, type ValoresHerramienta } from '../../../../../shared-ui/rediseno/index.ts';
import { CampoCaja, CampoFoxyControl } from './foxy-campos';
import { FoxyCapa } from './foxy-capa';
import { FoxyFuentesVentana, type FuentesVentana } from './foxy-fuentes-ventana';
import { FoxyPrevia } from './foxy-previa';
import { faltasVentana, foxyVentanas, pedidoVentana, resumenVentana, temasElegidos, valoresIniciales, type FoxyVentanaId } from './foxy-ventanas';
import { opcionesTemas, type TemaPlan } from './temas-plan';

const fallaEnvio = 'No pudimos iniciar la propuesta. Lo que elegiste sigue acá; volvé a intentar.';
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
  const ventana = foxyVentanas[id], name = useId(), marco = useRef<HTMLDivElement>(null);
  const [plan, setPlan] = useState(temas);
  // Sumar un archivo crea la conversación: mientras se vuelve a leer el aula, los temas ya vistos siguen a la vista.
  if (temas.length && temas !== plan) setPlan(temas);
  const [valores, setValores] = useState<ValoresHerramienta>(() => valoresIniciales(id, pedidoInicial, temaIdsIniciales ?? [], temas.length > 0));
  const [elegidas, setElegidas] = useState<readonly string[] | null>(() => fuentesIniciales ?? null);
  const [parte, setParte] = useState(0), [faltan, setFaltan] = useState<{ campo: string; texto: string }[]>([]);
  const [enviando, setEnviando] = useState(false), [falla, setFalla] = useState(''), [avisoSaldo, setAvisoSaldo] = useState(false);
  const conPlan = Array.isArray(valores.temas), ultima = parte === 2, trabado = ocupado || enviando;
  const s = saldo?.estado.snapshot, usado = s ? porcentajeUsado(s) : null, sinSaldo = usado !== null && usado >= 100;
  const nombres = (ids: readonly string[]) => plan.filter(tema => ids.includes(tema.id)).map(tema => tema.name);
  const elegidos = conPlan ? nombres(temasElegidos(valores)) : [String(valores.temas).trim()].filter(Boolean);
  const base = ventana.baseUnica ? [...fuentes.materiales, ...fuentes.adjuntos].find(item => item.id === elegidas?.[0]) : undefined;
  const leidas = elegidas?.filter(item => !fuentes.adjuntos.some(adjunto => adjunto.id === item)) ?? [];
  const cuantas = leidas.length + fuentes.adjuntos.length;
  const fuentesTexto = ventana.baseUnica ? base?.titulo ?? 'Falta elegir el material' : fuentes.conAula && !elegidas ? 'Toda el aula'
    : cuantas ? plural(cuantas, 'material', 'materiales') : fuentes.conAula ? 'Falta elegirlas' : 'Lo que sabe Foxy';
  const faltaDe = (campo: string) => faltan.find(item => item.campo === campo)?.texto;
  const partes = [
    { titulo: 'Tema', resumen: elegidos.length > 1 ? `${elegidos.length} temas` : elegidos[0] ?? 'Falta elegirlo' },
    { titulo: 'Fuentes', resumen: fuentesTexto }, { titulo: ventana.parte, resumen: resumenVentana(id, valores) },
  ];
  const cambiar = (cambio: Record<string, ValoresHerramienta[string]>) => {
    setValores(actual => ({ ...actual, ...cambio })); setFaltan(actual => actual.filter(item => !(item.campo in cambio))); setFalla('');
  };
  const enfocar = (campo?: string) => requestAnimationFrame(() => marco.current
    ?.querySelector<HTMLElement>(`${campo ? `[data-campo="${campo}"] ` : ''}:is(input, textarea, button):not(:disabled)`)?.focus());
  const irA = (destino: number, campo?: string) => { setParte(destino); enfocar(campo); };
  function faltas() {
    const lista = faltasVentana(id, valores);
    if (ventana.baseUnica && !base) lista.push({ campo: 'fuentes', texto: 'Elegí el material que querés adaptar o sumá un archivo.' });
    if (!ventana.baseUnica && fuentes.conAula && elegidas && !cuantas) lista.push({ campo: 'fuentes', texto: 'Elegí al menos un material, o dejá toda el aula.' });
    return lista;
  }
  const parteDe = (campo: string) => (campo === 'temas' ? 0 : campo === 'fuentes' ? 1 : 2);
  async function enviar() {
    const lista = faltas().sort((a, b) => parteDe(a.campo) - parteDe(b.campo));
    setFaltan(lista);
    if (lista.length) return irA(parteDe(lista[0].campo), lista[0].campo);
    if (sinSaldo) return setAvisoSaldo(true);
    if (trabado) return;
    setEnviando(true); setFalla('');
    try {
      const pedido = pedidoVentana(id, valores, nombres, base?.titulo);
      if (await onPreparar(pedido, [...temasElegidos(valores)], !fuentes.conAula ? undefined : elegidas ? leidas : 'AULA')) onClose();
      else setFalla(fallaEnvio);
    } catch { setFalla(fallaEnvio); } finally { setEnviando(false); }
  }
  const apoyo = ventana.baseUnica ? base ? `Parte de «${base.titulo}».` : 'Elegí de qué material partir.'
    : fuentes.conAula && !elegidas ? 'Se apoya en el plan, los materiales y las actividades del aula.'
      : cuantas ? `Se apoya en ${plural(cuantas, 'material', 'materiales')}.` : fuentes.conAula ? 'Elegí en qué se apoya.' : 'Se apoya en lo que sabe Foxy.';
  const campos = (lista: typeof ventana.como) => lista.map(campo =>
    <CampoFoxyControl key={campo.k} campo={campo} valores={valores} name={name} falta={faltaDe(campo.k)} onCambio={cambiar} />);
  const pie = <>
    <p>{usado === null ? 'Usa saldo de IA.' : `Usa saldo de IA. Llevás el ${usado} % de este mes.`}</p>
    <Boton disabled={trabado} onClick={() => (parte ? irA(parte - 1) : onClose())}>{parte ? 'Volver' : 'Cancelar'}</Boton>
    {!ultima && <Boton disabled={trabado} onClick={() => irA(parte + 1)}>Seguir</Boton>}
    <Boton variante="primario" ocupado={trabado} onClick={() => void enviar()}>{ventana.ok}</Boton>
  </>;
  return <FoxyCapa titulo={ventana.nombre} sub={contexto} icono={ventana.icono} tono={ventana.tono} partes={partes} parte={parte} onParte={n => irA(n)}
    mesaTitulo="Así va a quedar" mesa={<FoxyPrevia id={id} valores={valores} titulo={elegidos.join(', ')} apoyo={apoyo} />} pie={pie} bloqueada={trabado} onClose={onClose}>
    <div ref={marco} className="fmr-foxy-vc">
      {(falla || error) && <Nota tono="error" rol="alert">{falla || error}</Nota>}
      {avisoSaldo && sinSaldo && s && <Nota tono="aviso" rol="alert" como="div" titulo="Usaste todo tu saldo de IA de este mes">
        <p>{`Foxy vuelve a responder el ${diaRenovacion(s.renewsAt)}. Lo que elegiste queda en su lugar.`}</p>
        <Boton tamano="ch" onClick={() => saldo!.ver()}>Ver en qué lo usé</Boton>
      </Nota>}
      {parte === 0 && <>
        <CampoCaja k="temas" rotulo="Sobre qué tema" falta={faltaDe('temas')}>
          {conPlan ? <ListaTemas nombre="Temas del plan" temas={opcionesTemas(plan)} elegidos={temasElegidos(valores)} maximo={100} onCambio={ids => cambiar({ temas: ids })} />
            : <input className="fmr-entrada" aria-label="Sobre qué tema" maxLength={200} value={String(valores.temas)} placeholder="Ej.: ecuaciones con paréntesis"
              onChange={event => cambiar({ temas: event.target.value })} />}
        </CampoCaja>
        {campos(ventana.quien)}
      </>}
      {parte === 1 && <FoxyFuentesVentana {...fuentes} unica={ventana.baseUnica} name={name} temas={temasElegidos(valores)} elegidas={elegidas} falta={faltaDe('fuentes')}
        onElegir={ids => { setElegidas(ids); setFaltan(actual => actual.filter(item => item.campo !== 'fuentes')); }} />}
      {ultima && campos(ventana.como)}
    </div>
  </FoxyCapa>;
}
