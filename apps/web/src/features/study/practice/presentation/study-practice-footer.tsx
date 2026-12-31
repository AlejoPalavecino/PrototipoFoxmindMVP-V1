import { Boton } from '../../../../../../shared-ui/rediseno/index.ts';

/** El pie al resolver: siempre un paso para volver o dejarlo para después y, a la derecha, el que sigue. */
export function renderStudyPracticeFooter({ estado, busy, volver, seguir }: {
  /** Si se guardó, qué falta o qué usa saldo. */ estado: string; busy: boolean;
  volver: { texto: string; onClick: () => void }; seguir?: { texto: string; onClick: () => void };
}) {
  return (<>
    <p role="status">{estado}</p>
    <Boton disabled={busy && !!seguir} onClick={volver.onClick}>{volver.texto}</Boton>
    {seguir && <Boton variante="primario" disabled={busy} onClick={seguir.onClick}>{seguir.texto}</Boton>}
  </>);
}
