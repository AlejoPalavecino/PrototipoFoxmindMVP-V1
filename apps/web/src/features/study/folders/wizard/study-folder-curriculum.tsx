import { Boton } from '../../../../../../shared-ui/rediseno/index.ts';
import { EditorRecorrido, type EditorUnit } from '../../../../../../shared-ui/rediseno/editor-recorrido';
export function renderStudyFolderCurriculum({ method, analysisFailed, editUnits, onRetry, onManual, onUnits }: {
  method: 'manual' | 'ai' | 'classroom' | null;
  analysisFailed: boolean;
  editUnits: EditorUnit[];
  onRetry: () => void;
  onManual: () => void;
  onUnits: (units: EditorUnit[]) => void;
}) {
  return (method === 'ai' && analysisFailed ? (<div className="fmr-acc">
    <Boton variante="primario" onClick={onRetry}>Reintentar análisis</Boton>
    <Boton onClick={onManual}>Continuar manualmente</Boton>
  </div>) : (<EditorRecorrido
    units={editUnits}
    maxTemasPorUnidad={200}
    maxTemas={Infinity}
    onUnits={onUnits} />));

}
