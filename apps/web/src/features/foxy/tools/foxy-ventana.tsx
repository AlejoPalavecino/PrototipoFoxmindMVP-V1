import { useState } from 'react';
import { VentanaHerramienta, type SaldoVentana } from '../../../../../shared-ui/rediseno/index.ts';
import { foxyVentanas, pedidoVentana, temasElegidos, validaVentana, valoresIniciales, type FoxyVentanaId } from './foxy-ventanas';

type Tema = { id: string; name: string };
const fallaEnvio = 'No pudimos iniciar la propuesta. Lo que elegiste sigue acá; volvé a intentar.';

/**
 * Una herramienta de Foxy en la ventana del chat común (corte 9, parte 9c.2). Arma el pedido con la línea de la herramienta (FX-1)
 * y lo entrega con los temas del plan elegidos. Si el envío falla, la ventana sigue abierta con lo elegido.
 */
export function FoxyVentana({ id, contexto, temas, pedidoInicial = '', temaIdsIniciales, ocupado = false, error, saldo, onPreparar, onClose }: {
  id: FoxyVentanaId;
  /** El pie: con qué trabaja Foxy. */
  contexto: string;
  /** Temas del plan; sin plan, el tema se escribe. */
  temas: readonly Tema[];
  /** «Volver a preparar»: el pedido anterior y sus temas. */
  pedidoInicial?: string; temaIdsIniciales?: readonly string[];
  ocupado?: boolean; error?: string | null; saldo?: SaldoVentana | null;
  onPreparar: (pedido: string, temaIds: string[]) => Promise<boolean>; onClose: () => void;
}) {
  const ventana = foxyVentanas[id], conPlan = temas.length > 0;
  const [inicial] = useState(() => valoresIniciales(id, pedidoInicial, temaIdsIniciales ?? [], conPlan));
  const [enviando, setEnviando] = useState(false), [falla, setFalla] = useState('');
  const nombres = (ids: readonly string[]) => temas.filter(tema => ids.includes(tema.id)).map(tema => tema.name);
  async function enviar(valores: Parameters<typeof pedidoVentana>[1]) {
    setEnviando(true); setFalla('');
    try {
      if (await onPreparar(pedidoVentana(id, valores, nombres), [...temasElegidos(valores)])) onClose();
      else setFalla(fallaEnvio);
    } catch { setFalla(fallaEnvio); } finally { setEnviando(false); }
  }
  return <VentanaHerramienta nombre={ventana.nombre} sub={ventana.sub} etapas={ventana.etapas} ok={ventana.ok} contexto={contexto}
    inicial={inicial} temas={temas.map(tema => ({ valor: tema.id, label: tema.name }))} valida={validaVentana}
    ocupado={ocupado || enviando} error={falla || error} saldo={saldo} onEnviar={valores => void enviar(valores)} onClose={onClose} />;
}
