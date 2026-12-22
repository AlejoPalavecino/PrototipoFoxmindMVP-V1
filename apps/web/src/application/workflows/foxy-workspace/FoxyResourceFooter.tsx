import { DocumentDownloads } from '../../../../../shared-ui/document-downloads';
import type { DocumentIllustration } from '../../../../../shared-ui/document-pdf';
import { claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { resourceBodyWithoutRepeatedTitle } from '../../../../../../src/core/domain/documents/resource-markdown.ts';
import { teacherPlanningSheet } from '../../../features/foxy/index.ts';
import type { createFoxyWorkspaceActions, createFoxyWorkspaceRuntime } from '../../../features/foxy/index.ts';

type RuntimeState = ReturnType<ReturnType<typeof createFoxyWorkspaceRuntime>['getState']>;
type Actions = ReturnType<typeof createFoxyWorkspaceActions>;
type Props = {
  mode: 'discard' | 'edit' | 'sharing' | 'reading';
  resource: NonNullable<RuntimeState['resource']>;
  saved: { title: string; markdown: string };
  markdown: string;
  actions: Actions;
  inline: boolean;
  quiz: boolean;
  purpose: Parameters<typeof teacherPlanningSheet>[0];
  mutationLocked: boolean;
  invalid: boolean;
  creationLabel?: string;
  documentKind?: string;
  illustrations?: readonly DocumentIllustration[];
  availableIllustrations?: readonly DocumentIllustration[];
  onKeepEditing: () => void;
  onDiscarded: () => void;
  onCancel: () => void;
  onSaved: () => void;
  onBack: () => void;
  onEdit: () => void;
  onHandoff?: () => void;
  onLibrary: () => void;
};

/** Pie del recurso: descartar, guardar, volver o las acciones de lectura (editar, descargar y llevar). */
export function FoxyResourceFooter(props: Props) {
  const { resource, saved, markdown, actions, inline, quiz, mutationLocked } = props;
  return (
  <footer className="fmr-foxy-rec-pie">
    {props.mode === 'discard' ? (
      <>
        <button className={claseBoton()} type="button" onClick={props.onKeepEditing}>
          Seguir editando
        </button>
        <button
          type="button"
          className={claseBoton({ variante: 'peligro' })}
          onClick={() => {
            actions.resource.updateDraft({ title: saved.title, markdown: saved.markdown });
            props.onDiscarded();
          }}
        >
          Descartar
        </button>
      </>
    ) : props.mode === 'edit' ? (
      <>
        <button className={claseBoton()} type="button" disabled={mutationLocked || resource.busy} onClick={props.onCancel}>
          Cancelar
        </button>
        {resource.pending ? (
          <button className={claseBoton()} type="button" disabled={mutationLocked} onClick={() => void actions.resource.retry()}>
            Reintentar guardado
          </button>
        ) : (
          <button
            type="button"
            className={claseBoton({ variante: 'primario' })}
            disabled={!resource.dirty || resource.busy || mutationLocked || props.invalid}
            onClick={() => {
              void Promise.resolve(actions.resource.save()).then(result => {
                if (result === 'saved') props.onSaved();
              });
            }}
          >
            Guardar cambios
          </button>
        )}
      </>
    ) : props.mode === 'sharing' ? (
      <button className={claseBoton()} type="button" onClick={props.onBack}>
        <FoxmindIcon name="arrow-left" />
        Volver a la creación
      </button>
    ) : (
      <>
        {!inline && (
          <button className={claseBoton()} type="button" onClick={() => actions.resource.close()}>
            Cerrar
          </button>
        )}
        {!quiz && (
          <>
            {!inline && (
              <button className={claseBoton()}
                type="button"
                onClick={props.onEdit}
              >
                <FoxmindIcon name="edit" />
                Editar
              </button>
            )}
            <DocumentDownloads
              title={saved.title}
              markdown={markdown}
              kind={props.documentKind ?? props.creationLabel ?? 'Recurso de enseñanza'}
              sheet={teacherPlanningSheet(props.purpose, saved.title, resourceBodyWithoutRepeatedTitle(saved.title, markdown))}
              illustrations={props.illustrations} availableIllustrations={props.availableIllustrations}
            />
          </>
        )}
        {props.onHandoff && (
          <button
            type="button"
            className={claseBoton(inline && quiz ? { variante: 'primario' } : {})}
            disabled={quiz ? resource.dirty || resource.busy || !!resource.pending : undefined}
            onClick={props.onHandoff}
          >
            {props.creationLabel === 'Pensar una rúbrica'
              ? 'Usar rúbrica en una actividad'
              : 'Preparar en Actividades'}
          </button>
        )}
        {!quiz && (
          <button
            type="button"
            className={claseBoton({ variante: 'primario' })}
            onClick={props.onLibrary}
          >
            <FoxmindIcon name="book" />
            Llevar a Biblioteca
          </button>
        )}
      </>
    )}
  </footer>
  );
}
