import { claseBoton, rediseñoEscenas, rediseñoFoxy } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import type { AccionBanda, BandaDocente } from './banda-docente.ts';

/** Banda de bienvenida (una por pantalla, por eso sus ids son fijos): el paisaje de la escuela de fondo y Foxy delante, decorativos. Foxy AI es un enlace. */
export function InicioBanda({ banda, generadoEn, onAccion }: { banda: BandaDocente; generadoEn: string; onAccion: (accion: AccionBanda) => void }) {
  const titulo = 'inicio-banda-titulo', pasos = 'inicio-pasos-titulo', foxy = rediseñoFoxy[banda.foxy];
  return <>
    <section className="fmr-inicio-banda" aria-labelledby={titulo} style={{ backgroundImage: `url('${rediseñoEscenas[banda.escena ?? 'inicioDocente'].src}')` }}>
      <div className="fmr-inicio-banda-txt">
        <p className="fmr-inicio-sobre"><time dateTime={generadoEn}>{banda.sobre}</time></p>
        <h1 id={titulo}>{banda.titulo}</h1>
        <p className="fmr-inicio-rec">{banda.texto.fuerte ? <strong>{banda.texto.fuerte}</strong> : null}{banda.texto.resto}</p>
        <div className="fmr-inicio-acciones">
          {banda.acciones.map(accion => {
            const clase = claseBoton({ variante: accion.primaria ? 'primario' : undefined, tamano: 'gr' });
            if (accion.id === 'foxy') return <a key={accion.id} className={clase} href="/foxy-ai">
              <img src="/brand/foxy-mark-128.webp" alt="" width="22" height="22" />{accion.label}</a>;
            if (accion.href) return <a key={accion.id} className={clase} href={accion.href}>
              <FoxmindIcon name="folder" />{accion.label}</a>;
            return <button key={accion.id} type="button" className={clase} onClick={() => onAccion(accion)}>
              {accion.id === 'crear-actividad' || accion.id === 'crear-aula' ? <FoxmindIcon name="plus" /> : accion.id === 'unirse' ? <FoxmindIcon name="key" /> : null}{accion.label}</button>;
          })}
        </div>
      </div>
      <img className="fmr-inicio-foxy" src={foxy.src} width={foxy.width} height={foxy.height} alt="" aria-hidden="true" />
    </section>
    {banda.pasos ? <section className="fmr-tarjeta fmr-inicio-tarjeta" aria-labelledby={pasos}>
      <h2 id={pasos}>Cómo sigue</h2>
      <ol className="fmr-inicio-pasos">
        {banda.pasos.map(([paso, detalle], indice) => <li key={paso} aria-current={indice === 0 ? 'step' : undefined}>
          <b aria-hidden="true">{indice + 1}</b><span><strong>{paso}</strong><small>{detalle}</small></span></li>)}
      </ol>
    </section> : null}
  </>;
}
