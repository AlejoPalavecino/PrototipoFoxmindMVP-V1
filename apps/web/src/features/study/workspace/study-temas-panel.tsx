import type { ReactNode } from 'react';
import { Panel, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';

/**
 * «Temas de la carpeta» como en la maqueta: un panel lateral con las unidades, el dominio de cada tema y «Listo».
 * Sin temas marcados, Foxy trabaja con toda la carpeta. El contexto (aula vinculada y materiales) sigue a un paso.
 */
export function StudyTemasPanel({ practicados, total, elegidos, deshabilitado, rail, onTodaLaCarpeta, onContexto, onClose }: {
  practicados: number; total: number; elegidos: number; deshabilitado: boolean; rail: ReactNode;
  onTodaLaCarpeta: () => void; onContexto: () => void; onClose: () => void;
}) {
  const cuenta = elegidos ? `${elegidos} ${elegidos === 1 ? 'tema' : 'temas'}` : 'Toda la carpeta';
  return <Panel titulo="Temas de la carpeta" onClose={onClose}
    sub={`${practicados} de ${total} practicados. Marcá sobre cuáles trabaja Foxy; sin marcar, usa toda la carpeta.`}
    pie={<>
      <span className="fmr-estudio-temas-cuenta" aria-live="polite">{cuenta}</span>
      <button type="button" className={claseBoton()} onClick={onContexto}><FoxmindIcon name="link" />Contexto</button>
      <button type="button" className={claseBoton()} disabled={deshabilitado || !elegidos} onClick={onTodaLaCarpeta}>Toda la carpeta</button>
      <button type="button" className={claseBoton({ variante: 'primario' })} onClick={onClose}>Listo</button>
    </>}>
    <section className="fmr-estudio-s-rail-sheet" aria-label="Temas y materiales">{rail}</section>
  </Panel>;
}
