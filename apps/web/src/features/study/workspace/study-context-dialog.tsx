import { Boton, Dialogo } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import type { StudyDetail, StudyCollection } from '../model/study-contracts.ts';
import { StudyContext } from '../ui/study-context';
export function StudyContextDialog({
  detail,
  catalog,
  busy,
  working,
  ready,
  onReady,
  onWorking,
  onReload,
  onClose,
  onLibrary,
}: {
  detail: StudyDetail;
  catalog: StudyCollection;
  busy: boolean;
  working: boolean;
  ready: boolean;
  onReady: (value: boolean) => void;
  onWorking: (value: boolean) => void;
  onReload: () => Promise<void>;
  onClose: () => void;
  onLibrary: () => void;
}) {
  return (
    <Dialogo cerrarAfuera={false}
      sub="Vincular un aula es opcional. Tus archivos siempre son privados."
      titulo="El contexto de tu carpeta"
      ancho
      onClose={onClose}
      pie={
        <>
          <Boton disabled={working} onClick={onClose}>Cancelar</Boton>
          <Boton disabled={working} onClick={onLibrary}><FoxmindIcon name="book" />Abrir biblioteca</Boton>
          <Boton type="submit" form="study-context-form" variante="primario" ocupado={working} disabled={!ready}>
            <FoxmindIcon name="check" />
            {working ? 'Guardando…' : 'Guardar contexto'}
          </Boton>
        </>
      }
    >
      <StudyContext
        onSaveAvailability={onReady}
        onWorkingChange={onWorking}
        detail={detail}
        catalog={catalog}
        busy={busy}
        onReload={onReload}
        onClose={onClose}
        onLibrary={onLibrary}
      />
    </Dialogo>
  );
}
