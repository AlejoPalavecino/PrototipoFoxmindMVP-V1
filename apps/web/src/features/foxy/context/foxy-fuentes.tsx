import { useId, useState } from 'react';
import type { ChatAttachment } from '../../../../../../src/core/contracts/chat-attachments';
import type { FoxySelection } from '../../../../../../src/core/domain/foxy/foxy-ai';
import type { FoxySourceKind } from '../../../../../../src/core/domain/foxy/source-query';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { Boton, Dialogo, EstadoCarga, Panel, ZonaSubida } from '../../../../../shared-ui/rediseno/index.ts';
import type { FoxyCurriculum, FoxySource } from '../api/foxy-client';
import type { FoxyChatState } from '../conversations/foxy-chat-view-types';

// «Fuentes de Foxy» (corte 9, parte 9b.2): lo que Foxy lee en esta conversación. En un aula, el alcance (aula completa o
// temas y fuentes elegidas) y sus materiales; en cualquier contexto, los adjuntos privados del chat. En contexto general,
// sólo adjuntos (FX-4). Los topes son los vigentes: hasta 20 fuentes y 6 documentos por pedido, adjuntos incluidos.

const MAX_FUENTES = 20, MAX_DOCUMENTOS = 6;
const SUBIDA = { accept: '.pdf,.doc,.docx,.ppt,.pptx', maxBytes: 20_000_000 };
const tipos = [
  { value: 'PLAN', label: 'Planes' },
  { value: 'MATERIAL', label: 'Materiales' },
  { value: 'ACTIVITY', label: 'Actividades' },
] as const;

/** Cuántos documentos suman las fuentes elegidas: el tope de 6 cuenta documentos, no fuentes. */
export function documentosElegidos(sources: FoxyChatState['sources'], selection: FoxySelection) {
  return Object.values(sources)
    .flatMap(page => page.items)
    .filter(source => selection.sourceIds.includes(source.sourceId))
    .reduce((total, source) => total + source.documentCount, 0);
}

export function FoxyFuentes({
  classroomName,
  curriculum,
  selection,
  sources,
  attachments,
  attachmentHref,
  scopeEnabled,
  disabled,
  error,
  onContext,
  onFull,
  onTopic,
  onSource,
  onLoad,
  onUpload,
  onRemove,
  onOpenSource,
  onClose,
}: {
  /** Nombre del aula; sin él, la conversación es de contexto general y sólo hay adjuntos. */
  classroomName?: string | null;
  curriculum?: FoxyCurriculum | null;
  selection?: FoxySelection;
  sources?: FoxyChatState['sources'];
  attachments: ChatAttachment[];
  attachmentHref?: (id: string) => string;
  /** Se puede cambiar el alcance: el aula permite generar y no hay un pedido en curso. */
  scopeEnabled?: boolean;
  disabled?: boolean;
  error?: string | null;
  onContext: () => void;
  onFull: (enabled: boolean) => void;
  onTopic: (id: string) => void;
  onSource: (id: string) => void;
  onLoad: (kind: FoxySourceKind) => Promise<unknown> | void;
  onUpload: (id: string, file: File) => Promise<void>;
  onRemove: (id: string) => void;
  onOpenSource?: (source: FoxySource) => void;
  onClose: () => void;
}) {
  const id = useId();
  const [kind, setKind] = useState<FoxySourceKind>('MATERIAL');
  const [cargando, setCargando] = useState<FoxySourceKind | null>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [falla, setFalla] = useState('');
  const [quitando, setQuitando] = useState<ChatAttachment>();
  const aula = !!classroomName && !!curriculum && !!selection && !!sources;
  const completa = selection?.mode === 'ALL_CLASSROOM';
  // El servidor cuenta en el tope los documentos del aula y los archivos privados de la conversación.
  const documentos = aula ? documentosElegidos(sources, selection) + attachments.length : 0;
  async function cargar(valor: FoxySourceKind) {
    setCargando(valor);
    try {
      await onLoad(valor);
    } finally {
      setCargando(actual => (actual === valor ? null : actual));
    }
  }
  async function subir(archivo: File) {
    setSubiendo(true);
    setFalla('');
    try {
      await onUpload(crypto.randomUUID(), archivo);
    } catch (failure) {
      setFalla(failure instanceof Error ? failure.message : 'No pudimos sumar el archivo. Volvé a intentar.');
    } finally {
      setSubiendo(false);
    }
  }
  const pagina = sources?.[kind];
  const lista = completa ? sources?.MATERIAL : pagina;
  return (
    <Panel
      titulo="Fuentes de Foxy"
      sub="Lo que Foxy lee para responderte en esta conversación."
      onClose={onClose}
      pie={
        <Boton variante="primario" onClick={onClose}>
          Listo
        </Boton>
      }
    >
      <div className="fmr-foxy-f-fuentes">
        <div className="fmr-foxy-f-ctx">
          <span className="fmr-renglon-ic" aria-hidden="true">
            <FoxmindIcon name={aula ? 'layers' : 'lock'} />
          </span>
          <span className="fmr-renglon-t">
            <strong>{aula ? classroomName : 'Contexto general'}</strong>
            <small>{aula ? 'Materiales del aula y tus archivos' : 'Sólo tus archivos de esta conversación'}</small>
          </span>
          <Boton tamano="ch" variante="plano" disabled={disabled} onClick={onContext}>
            {aula ? 'Cambiar' : 'Elegir un aula'}
          </Boton>
        </div>

        {aula && (
          <section className="fmr-hist-sec" aria-labelledby={`${id}-aula`}>
            <div className="fmr-foxy-f-fila">
              <h3 id={`${id}-aula`}>Biblioteca de {classroomName}</h3>
              {!completa && (
                <span className="fmr-hist-n">
                  {documentos} de {MAX_DOCUMENTOS} documentos
                </span>
              )}
            </div>
            <fieldset className="fmr-foxy-f-modo" disabled={!scopeEnabled}>
              <legend className="fmr-solo-lector">Qué lee Foxy del aula</legend>
              <label>
                <input
                  type="radio"
                  name={`${id}-modo`}
                  checked={completa}
                  onChange={() => onFull(true)}
                />
                Aula completa
              </label>
              <label>
                <input
                  type="radio"
                  name={`${id}-modo`}
                  checked={!completa}
                  onChange={() => {
                    onFull(false);
                    if (!sources[kind].items.length) void cargar(kind);
                  }}
                />
                Elegir temas y fuentes
              </label>
            </fieldset>
            {completa ? (
              <p className="fmr-hist-vacio">Foxy lee el plan, los materiales y las actividades del aula, actualizados.</p>
            ) : (
              <>
                {curriculum.units.some(unit => unit.topics.length) && (
                  <fieldset className="fmr-foxy-f-temas" disabled={!scopeEnabled}>
                    <legend>Temas del plan</legend>
                    {curriculum.units.map(unit =>
                      unit.topics.map(topic => {
                        const elegido = selection.topicIds.includes(topic.id);
                        return (
                          <label key={topic.id} className="fmr-foxy-f-tema">
                            <input
                              type="checkbox"
                              checked={elegido}
                              disabled={!elegido && selection.topicIds.length >= 100}
                              onChange={() => onTopic(topic.id)}
                            />
                            {topic.name}
                          </label>
                        );
                      }),
                    )}
                  </fieldset>
                )}
                <div className="fmr-foxy-f-tipos" role="group" aria-label="Tipo de fuente">
                  {tipos.map(tipo => (
                    <button
                      key={tipo.value}
                      type="button"
                      aria-pressed={kind === tipo.value}
                      onClick={() => {
                        setKind(tipo.value);
                        if (!sources[tipo.value].items.length) void cargar(tipo.value);
                      }}
                    >
                      {tipo.label}
                    </button>
                  ))}
                </div>
              </>
            )}
            <ul className="fmr-foxy-f-lista" aria-label={completa ? 'Materiales del aula' : tipos.find(t => t.value === kind)?.label}>
              {lista?.items.map(source => {
                const elegido = selection.sourceIds.includes(source.sourceId);
                const tope = selection.sourceIds.length >= MAX_FUENTES || documentos + source.documentCount > MAX_DOCUMENTOS;
                const abrir = source.kind === 'MATERIAL' && source.available && onOpenSource;
                return (
                  <li key={source.sourceId} className="fmr-hist-fila">
                    {completa ? (
                      <span className="fmr-foxy-f-fuente">
                        <FoxmindIcon name="file-text" />
                        <span className="fmr-renglon-t">
                          <strong>{source.title}</strong>
                          <small>{source.available ? 'En contexto' : 'No disponible'}</small>
                        </span>
                      </span>
                    ) : (
                      <label className="fmr-foxy-f-fuente">
                        <input
                          type="checkbox"
                          checked={elegido}
                          disabled={!scopeEnabled || !source.available || (!elegido && tope)}
                          onChange={() => onSource(source.sourceId)}
                        />
                        <span className="fmr-renglon-t">
                          <strong>{source.title}</strong>
                          <small>{source.available ? `${source.documentCount} ${source.documentCount === 1 ? 'documento' : 'documentos'}` : 'No disponible'}</small>
                        </span>
                      </label>
                    )}
                    {abrir && (
                      <button
                        type="button"
                        className="fmr-icono"
                        aria-label={`Abrir «${source.title}»`}
                        title="Abrir en el aula"
                        onClick={() => onOpenSource(source)}
                      >
                        <FoxmindIcon name="chevron-right" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            {(cargando === (completa ? 'MATERIAL' : kind)) && <EstadoCarga texto="Consultando las fuentes del aula" />}
            {!lista?.items.length && !cargando && (
              <p className="fmr-hist-vacio">{completa ? 'Todavía no hay materiales en el aula.' : 'No hay fuentes de este tipo en el aula.'}</p>
            )}
            {lista?.next && (
              <div className="fmr-acc">
                <Boton
                  tamano="ch"
                  variante="plano"
                  ocupado={!!cargando}
                  onClick={() => void cargar(completa ? 'MATERIAL' : kind)}
                >
                  Ver más fuentes
                </Boton>
              </div>
            )}
          </section>
        )}

        <section className="fmr-hist-sec" aria-labelledby={`${id}-propios`}>
          <h3 id={`${id}-propios`}>Sólo para esta conversación</h3>
          <p className="fmr-hist-vacio">
            {aula ? 'No se publican en el aula ni los ve tu grupo.' : 'Son privados: Foxy los lee en las próximas consultas de este chat.'}
          </p>
          {attachments.length > 0 && (
            <ul className="fmr-foxy-f-lista">
              {attachments.map(item => (
                <li key={item.id} className="fmr-hist-fila">
                  {attachmentHref ? (
                    <a className="fmr-foxy-f-fuente" href={attachmentHref(item.id)} target="_blank" rel="noopener noreferrer">
                      <FoxmindIcon name="attach" />
                      <span className="fmr-renglon-t">
                        <strong>{item.name}</strong>
                        <small>Privado · en contexto</small>
                      </span>
                    </a>
                  ) : (
                    <span className="fmr-foxy-f-fuente">
                      <FoxmindIcon name="attach" />
                      <span className="fmr-renglon-t">
                        <strong>{item.name}</strong>
                        <small>Privado · en contexto</small>
                      </span>
                    </span>
                  )}
                  <button
                    type="button"
                    className="fmr-icono"
                    disabled={disabled}
                    aria-label={`Quitar «${item.name}»`}
                    onClick={() => setQuitando(item)}
                  >
                    <FoxmindIcon name="trash" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {subiendo ? (
            <EstadoCarga texto="Cargando y comprobando el archivo" />
          ) : (
            <ZonaSubida
              id={`${id}-subida`}
              titulo="Arrastrá un archivo acá"
              ayuda="PDF, Word o PowerPoint · hasta 20 MB"
              {...SUBIDA}
              disabled={disabled}
              onArchivos={([archivo]) => void subir(archivo)}
              onRechazo={() => setFalla('Elegí un PDF, Word o PowerPoint de hasta 20 MB.')}
            />
          )}
          {(falla || error) && (
            <p className="fmr-foxy-aviso" role="alert">
              {falla || error}
            </p>
          )}
        </section>
      </div>
      {quitando && (
        <Dialogo
          titulo={`¿Quitar «${quitando.name}»?`}
          onClose={() => setQuitando(undefined)}
          pie={
            <>
              <Boton variante="plano" onClick={() => setQuitando(undefined)}>
                Conservar
              </Boton>
              <Boton
                variante="primario"
                disabled={disabled}
                onClick={() => {
                  onRemove(quitando.id);
                  setQuitando(undefined);
                }}
              >
                Quitar archivo
              </Boton>
            </>
          }
        >
          <p>Deja de usarse en las próximas consultas de este chat. Las respuestas anteriores se conservan.</p>
        </Dialogo>
      )}
    </Panel>
  );
}
