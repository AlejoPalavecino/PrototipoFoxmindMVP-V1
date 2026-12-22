import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { Menu, claseBoton, type MenuItem } from '../../../../../shared-ui/rediseno/index.ts';
import { StudyConfirmation } from '../ui/study-confirmation';

/** «⋯» de la carpeta: qué ve el docente, la estrategia, archivar y eliminar, que se confirma aparte. */
export function StudyFolderOptions({
  folderName,
  busy,
  archived,
  deleteConfirmation,
  onArchive,
  onDelete,
  onCancelDelete,
  onConfirmDelete,
  onSharedStrategy,
  onProgressSharing,
}: {
  folderName: string;
  busy: boolean;
  archived: boolean;
  deleteConfirmation: boolean;
  onArchive: () => void;
  onDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => Promise<void>;
  onSharedStrategy?: () => void;
  /** D5: compartir el estado de los temas con el docente del aula vinculada. */
  onProgressSharing?: () => void;
}) {
  const libre = (accion: () => void) => () => { if (!busy) accion(); };
  const items: MenuItem[] = [
    ...(onProgressSharing ? [{ id: 'avance', label: 'Compartir mi estudio con el docente', desc: 'Elegís si ve cómo venís con cada tema', onSelect: libre(onProgressSharing) }] : []),
    ...(onSharedStrategy ? [{ id: 'estrategia', label: 'Compartir estrategia', desc: 'Contale qué te ayuda a aprender', onSelect: libre(onSharedStrategy) }] : []),
    { id: 'archivar', label: archived ? 'Reactivar carpeta' : 'Archivar carpeta',
      desc: archived ? 'Volvés a estudiar con Foxy acá' : 'Conserva tu trabajo y cancela avisos pendientes', onSelect: libre(onArchive) },
    { id: 'eliminar', label: 'Eliminar carpeta', peligro: true, onSelect: libre(onDelete) },
  ];
  return <>
    <Menu label="Opciones de la carpeta" items={items} clase={`${claseBoton({ tamano: 'ch' })} fmr-estudio-folder-options-launch`}>
      <FoxmindIcon name="more" /><span className="fmr-solo-lector">Opciones de la carpeta</span>
    </Menu>
    {deleteConfirmation && (
      <StudyConfirmation
        title="Eliminar carpeta"
        confirmLabel="Eliminar carpeta"
        destructive
        busy={busy}
        description={`Vas a perder el acceso a «${folderName}» y se cancelarán sus avisos pendientes. Los eventos que ya agregaste a Agenda se conservan.`}
        onClose={() => onCancelDelete()}
        onConfirm={onConfirmDelete}
      />
    )}
  </>;
}
