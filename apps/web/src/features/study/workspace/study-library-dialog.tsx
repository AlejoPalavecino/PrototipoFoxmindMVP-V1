import { Dialogo, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { ChatAttachmentList } from '../../../../../shared-ui/ChatAttachmentControls';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import type { StudyDetail, StudyCollection, StudyTopic } from '../model/study-contracts.ts';
import type { useChatAttachments } from '../../../shared/use-chat-attachments';
import type { StudyRun } from '../model/study-commands.ts';
import { StudyLibrary } from '../ui/study-library';
export function StudyLibraryDialog({
  detail,
  catalog,
  busy,
  run,
  attachments,
  attachmentsDisabled,
  onRemove,
  onStudyTopic,
  onContext,
  onClose,
}: {
  detail: StudyDetail;
  catalog: StudyCollection;
  busy: boolean;
  run: StudyRun;
  attachments: Pick<ReturnType<typeof useChatAttachments>, 'items' | 'error'>;
  attachmentsDisabled: boolean;
  onRemove: (id: string) => void;
  onStudyTopic: (topic: StudyTopic) => void;
  onContext: () => void;
  onClose: () => void;
}) {
  return (
    <Dialogo
      sub="Tus fuentes, siempre a mano para conversar."
      pie={
        <button className={claseBoton()} onClick={onClose}>
          <FoxmindIcon name="arrow-left" />
          Volver al chat
        </button>
      }
      titulo="Biblioteca de contexto"
      onClose={onClose}
    >
      <div className="fmr-estudio-pa-tray fmr-estudio-library-dialog">
      <StudyLibrary
        detail={detail}
        catalog={catalog}
        busy={busy}
        run={run}
        onContext={onContext}
        onClose={onClose}
        onStudyTopic={onStudyTopic}
        attachments={
          attachments.items.length ? (
            <section className="fmr-estudio-chat-attachments">
              <h3>Adjuntos de este chat</h3>
              <ChatAttachmentList
                items={attachments.items}
                error={attachments.error}
                disabled={attachmentsDisabled}
                onRemove={onRemove}
              />
            </section>
          ) : undefined
        }
      />
      </div>
    </Dialogo>
  );
}
