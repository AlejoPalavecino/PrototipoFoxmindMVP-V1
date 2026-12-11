import type { ReactNode } from 'react';
import { Dialogo, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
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
  overview,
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
  /** Temas, materiales y repaso: desde 11g la carpeta no tiene columna lateral, así que viven sólo acá, en todo ancho. */
  overview?: ReactNode;
}) {
  return (
    <Dialogo cerrarAfuera={false}
      sub="Vincular un aula es opcional. Tus archivos siempre son privados."
      titulo="El contexto de tu carpeta"
      ancho
      onClose={onClose}
      pie={
        <>
          <button className={claseBoton()} disabled={working} onClick={onClose}>
            Cancelar
          </button>
          <button className={claseBoton()} disabled={working} onClick={onLibrary}>
            <FoxmindIcon name="book" />
            Abrir biblioteca
          </button>
          <button type="submit" form="study-context-form" className={claseBoton({ variante: 'primario' })} disabled={!ready}>
            <FoxmindIcon name="check" />
            {working ? 'Guardando…' : 'Guardar contexto'}
          </button>
        </>
      }
    >
      <div className="fmr-estudio-context-dialog">
      {overview && <section className="fmr-estudio-s-rail-sheet" aria-label="Temas y materiales">{overview}</section>}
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
      </div>
    </Dialogo>
  );
}
