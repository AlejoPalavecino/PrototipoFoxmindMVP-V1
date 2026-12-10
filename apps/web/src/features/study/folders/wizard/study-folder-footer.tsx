import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import { claseBoton } from '../../../../../../shared-ui/rediseno/index.ts';

export function renderStudyFolderFooter({ disabled, advanceDisabled, actionLabel, hasPrevious, onSave, onBack }: {
  disabled: boolean;
  advanceDisabled: boolean;
  actionLabel: string;
  hasPrevious: boolean;
  onSave: () => void;
  onBack: () => void;
}) {
  return (<footer>
    <button type="button" className={claseBoton({ variante: 'plano' })} disabled={disabled} onClick={onSave}>
      <FoxmindIcon name="folder" />
      Guardar y salir
    </button>
    <div className="fmr-asist-acciones">
      {hasPrevious && (<button type="button" className={claseBoton({})} disabled={disabled} onClick={onBack}>
        <FoxmindIcon name="arrow-left" />
        Atrás
      </button>)}
      <button type="submit" className={claseBoton({ variante: 'primario' })} disabled={advanceDisabled}>
        {actionLabel}
        <FoxmindIcon name="arrow-right" />
      </button>
    </div>
  </footer>);
}
