import Link from 'next/link';
import type { ReactNode } from 'react';
import { rediseñoFoxy } from '../../../../../shared-ui/rediseno/index';
import { accountSide, type AccountEntryView } from '../model/account-view';

function Logo({ wordmark, movil = false }: { wordmark: string; movil?: boolean }) {
  return <Link className={movil ? 'fmr-acceso-logo fmr-acceso-logo-movil' : 'fmr-acceso-logo'} href="/sign-in">
    <img src="/brand/foxy-mark-128.webp" alt="" width="128" height="128" /><img src={`/brand/${wordmark}.svg`} alt="FoxMind" width="120" height="26" />
  </Link>;
}

/** Marco de las pantallas de acceso: la columna de Foxy a la izquierda y el formulario a la derecha. En pantallas angostas queda sólo el formulario. */
export function AccessFrame({ view, welcome = false, title, description, busy, accesibilidad, children }: {
  view: AccountEntryView; welcome?: boolean; title: string; description: string; busy: boolean; children: ReactNode;
  /** El acceso a «Accesibilidad», en la esquina: se puede elegir antes de tener una cuenta. */ accesibilidad?: ReactNode;
}) {
  const side = accountSide[welcome ? 'welcome' : view], foxy = rediseñoFoxy[side.foxy];
  return <div className="fmr-acceso">
    <aside className="fmr-acceso-lado fmr-oscuro">
      <Logo wordmark="wordmark-crema" />
      <div className="fmr-acceso-msj"><p>{side.lema}</p><p>{side.texto}</p></div>
      <img className="fmr-acceso-foxy" src={foxy.src} alt="" width={foxy.width} height={foxy.height} />
    </aside>
    <main id="main" className="fmr-acceso-main">
      <div className="fmr-acceso-arriba"><Logo wordmark="wordmark" movil />{accesibilidad}</div>
      <section className="fmr-acceso-caja" aria-label={title} aria-busy={busy}>
        {welcome ? <img className="fmr-acceso-fin" src={rediseñoFoxy.exito.src} alt="" width={rediseñoFoxy.exito.width} height={rediseñoFoxy.exito.height} /> : null}
        <h1>{title}</h1><p className="fmr-acceso-sub">{description}</p>{children}</section>
    </main>
  </div>;
}
