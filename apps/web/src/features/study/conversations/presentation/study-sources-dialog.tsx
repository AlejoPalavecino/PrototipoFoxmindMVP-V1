import { Dialogo } from '../../../../../../shared-ui/rediseno/index.ts';
import type { StudySource, StudyTurn } from '../../model/study-contracts.ts';
import type { ChatAttachment } from '../../../../shared/chat-attachments';
export function StudySourcesDialog({
  citedSources,
  sources,
  attachments,
  onClose,
}: {
  citedSources: NonNullable<StudyTurn['sourceRefs']>;
  sources: StudySource[];
  attachments: Pick<ChatAttachment, 'id' | 'name'>[];
  onClose: () => void;
}) {
  return (
    <Dialogo titulo="Fuentes consultadas" onClose={() => onClose()}>
      <ul className="fmr-estudio-citadas">
        {citedSources.map((ref) => {
          const source = sources.find((item) => item.id === ref.id && item.version === ref.version);
          const attachment = attachments.find((item) => item.id === ref.id);
          const nombre = source?.title ?? attachment?.name ?? 'Fuente no disponible';
          return (
            <li key={`${ref.id}:${ref.version}`}>
              <p><strong>{nombre}</strong>{ref.locator && <small> · {ref.locator}</small>}</p>
              {ref.quote && <blockquote className="fmr-extracto">«{ref.quote}»</blockquote>}
            </li>
          );
        })}
      </ul>
    </Dialogo>
  );
}
