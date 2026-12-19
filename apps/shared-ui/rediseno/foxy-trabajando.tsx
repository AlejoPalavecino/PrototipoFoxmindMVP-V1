import { useEffect, useState, type ReactNode } from 'react';
import { rediseñoFoxy } from './assets';

export const MS_DEMORA = 12000;

export type PropsFoxyTrabajando = {
  titulo: string;
  /** Lo que está pasando ahora. Si hay etapas, se muestra la etapa actual en su lugar. */
  detalle?: string;
  /** Etapas que el servidor informa (FX-5): nunca se avanzan con un reloj. */
  etapas?: readonly string[];
  etapa?: number;
  /** Pie con lo que conviene saber mientras espera, o una acción como «Cancelar». */
  nota?: ReactNode;
  compacta?: boolean;
  /** Pasados 12 s sin respuesta, avisa que tarda más de lo habitual. */
  demora?: boolean;
};

/** «Foxy trabajando»: el único cargador de la app. Foxy se balancea y, con etapas reales, el sendero marca el avance. */
export function FoxyTrabajando({ titulo, detalle, etapas, etapa = 0, nota, compacta, demora }: PropsFoxyTrabajando) {
  const [tarda, setTarda] = useState(false);
  useEffect(() => {
    if (!demora) return;
    const reloj = setTimeout(() => setTarda(true), MS_DEMORA);
    return () => clearTimeout(reloj);
  }, [demora]);
  const foxy = rediseñoFoxy.pensando;
  const actual = etapas?.length ? Math.min(Math.max(etapa, 0), etapas.length - 1) : -1;
  const texto = tarda ? 'Está tardando más de lo habitual. Seguimos esperando la respuesta.' : actual >= 0 ? etapas![actual] : detalle;
  return <section className={compacta ? 'fmr-foxy-trabajando fmr-foxy-trabajando-compacta' : 'fmr-foxy-trabajando'} role="status" aria-live="polite" aria-atomic="true">
    <img src={foxy.src} width={foxy.width} height={foxy.height} alt="" aria-hidden="true" />
    <div>
      <h3>{titulo}</h3>
      <p className="fmr-foxy-trabajando-paso">
        {actual < 0 ? <span className="fmr-puntos" aria-hidden="true"><i /><i /><i /></span> : null}
        {texto ? <span key={texto}>{texto}</span> : null}
      </p>
      {actual >= 0 ? <ol className="fmr-sendero" aria-label={`Etapa ${actual + 1} de ${etapas!.length}`}>
        {etapas!.map((nombre, indice) => <li key={nombre} className={indice < actual ? 'fmr-hecha' : indice === actual ? 'fmr-ahora' : undefined}
          aria-current={indice === actual ? 'step' : undefined}><span className="fmr-solo-lector">{nombre}</span></li>)}
      </ol> : null}
      {nota && !compacta ? <div className="fmr-foxy-trabajando-pie">{nota}</div> : null}
    </div>
  </section>;
}
