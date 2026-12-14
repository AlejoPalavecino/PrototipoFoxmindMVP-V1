import type { HomeResponse, HomeTarget } from '../../../../../../src/core/domain/home/home.ts';
import { EstadoError, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { learningCover } from '../../../../../shared-ui/parity-assets.ts';

/**
 * «Seguí donde dejaste» (corte 4, parte 4d.1; IN-3): la carpeta de Mi estudio que trae el módulo `study`. Dice
 * cuántas preguntas practicó, nunca cuántas acertó (D2), y el tema que sugiere Foxy, el mismo de la carpeta.
 */
export function SeguiDondeDejaste({ data, onAction, onRetry }: { data: HomeResponse; onAction: (target: HomeTarget) => void; onRetry: () => void }) {
  const page = data.modules.study;
  if (page.status === 'not-applicable') return null;
  const carpeta = page.status === 'ready' ? page.items[0] : undefined;
  const dia = (instante: string) => new Intl.DateTimeFormat('es-AR', { timeZone: data.timeZone, day: 'numeric', month: 'long' }).format(new Date(instante));
  return <section className="fmr-tarjeta fmr-inicio-tarjeta" aria-labelledby="inicio-estudio-titulo">
    <header className="fmr-inicio-cabeza">
      <div><h2 id="inicio-estudio-titulo">Seguí donde dejaste</h2>
        {carpeta ? <p className="fmr-inicio-sub">Tu estudio en «{carpeta.title}»</p> : null}</div>
      <a className="fmr-enlace" href="/carpetas-de-estudio">Mi estudio</a>
    </header>
    {page.status === 'error' ? <EstadoError titulo="No pudimos cargar tu estudio." onReintentar={onRetry} />
      : !carpeta ? <p className="fmr-inicio-pozo"><span>Todavía no tenés carpetas de estudio. Armá una para practicar los temas a tu ritmo.{' '}
        <a className="fmr-enlace" href="/carpetas-de-estudio?crear=1">Crear una carpeta</a></span></p>
        : <div className="fmr-inicio-estudio">
          <img className="fmr-inicio-portada" src={learningCover(carpeta.bannerKey)} alt="" width="64" height="64" />
          <div className="fmr-inicio-crece">
            <strong>{carpeta.subject}</strong>
            <p>{carpeta.lastPractice ? `Practicaste ${carpeta.lastPractice.questions} ${carpeta.lastPractice.questions === 1 ? 'pregunta' : 'preguntas'} el ${dia(carpeta.lastPractice.finalizedAt)}.`
              : 'Todavía no practicaste en esta carpeta.'}{carpeta.suggestedTopic ? ` Foxy te sugiere repasar «${carpeta.suggestedTopic.title}».` : ''}</p>
            <button type="button" className={claseBoton({ tamano: 'ch' })} onClick={() => onAction(carpeta.target)}>{carpeta.suggestedTopic ? 'Repasar este tema' : 'Abrir la carpeta'}</button>
          </div>
        </div>}
  </section>;
}
