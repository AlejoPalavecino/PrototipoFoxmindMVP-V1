'use client';
import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import type { MaterialMetadata as Metadata, MaterialsOperations } from '../model/materials-operations.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import type { FileState } from '../../../../../../src/core/contracts/materials.ts';
import type { ClassroomCreationContext } from '../../../../../../src/core/contracts/academic-context.ts';
import { Boton, Dialogo, Nota, Segmentado, useConfirmar, ZonaSubida, type ArchivoRechazado } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import { createTextDocument } from '../../../../../shared-ui/text-document';
import { MaterialForm, materialIncompleto } from './MaterialForm.tsx';
import { emptyMaterial, type MaterialKind, type WrittenSource } from './material-draft.ts';
import { archivoRechazado, useRevisionArchivo } from './use-revision-archivo.ts';

const formatos = '.pdf,.doc,.docx,.ppt,.pptx,.xlsx,.jpg,.jpeg,.png,.zip';
const motivos: Record<ArchivoRechazado<File>['motivo'], string> = {
  tipo: 'Ese tipo de archivo no se puede publicar. Probá con PDF, Word, PowerPoint, Excel, una imagen o un ZIP.',
  tamano: 'El archivo supera el máximo de 50 MB.', cantidad: 'Elegí un solo archivo por vez.',
};
const textDocument = (title: string, body: string) => new File([createTextDocument(title, body) as BlobPart], 'material.docx', {
  type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
});

/** El destino que pide quien abre el diálogo (un tema del plan), si la unidad sigue en el aula. */
function destinoDe(context: ClassroomCreationContext | null | undefined, room: Detail): Partial<Metadata> | null {
  const unit = context ? room.units.find(item => item.id === context.unitId) : undefined;
  return unit?.id ? { unitId: unit.id, topicId: unit.topics.find(item => item.id === context!.topicIds[0])?.id ?? null } : null;
}

/** El archivo elegido y en qué está su revisión de seguridad. */
function ArchivoElegido({ file, busy, onConsultar }: { file: FileState; busy: boolean; onConsultar: () => void }) {
  const rechazado = archivoRechazado(file);
  return <div className="fmr-mat-archivo" data-estado={file.ready ? 'listo' : rechazado ? 'error' : 'revision'} role={rechazado ? 'alert' : 'status'}>
    <span className="fmr-mat-archivo-ic" aria-hidden="true"><FoxmindIcon name={file.ready ? 'check' : rechazado ? 'warning' : 'clock'} /></span>
    <span className="fmr-mini-txt"><strong>{file.name}</strong><small>{file.ready ? 'Archivo aprobado. Ya podés publicarlo.'
      : rechazado ? 'El archivo no está aprobado. Elegí otro archivo o volvé a consultar la revisión.'
        : 'Archivo en revisión. Todavía no está disponible para publicar ni descargar.'}</small></span>
    {!file.ready ? <Boton tamano="ch" disabled={busy} onClick={onConsultar}>Consultar revisión</Boton> : null}
  </div>;
}

/**
 * «Subir material» en un solo diálogo, como la maqueta: un archivo o un apunte escrito, y sus datos debajo. Las reglas no
 * cambian: el archivo se sube y se revisa al elegirlo, sólo se publica aprobado, el apunte se guarda como documento, y si
 * después de publicar falla la actualización se puede reintentar sin volver a publicar.
 */
export function MaterialPublishing({ api, room, reload, refresh, onPublished, uploadContext, onUploadContextConsumed, active = true, onUploadClose }: {
  api: MaterialsOperations;
  room: Detail;
  reload: () => Promise<void>;
  refresh?: () => Promise<void>;
  onPublished?: () => void;
  uploadContext?: ClassroomCreationContext | null;
  onUploadContextConsumed?: () => void;
  active?: boolean;
  onUploadClose?: () => void;
}) {
  const id = useId();
  const [visto, setVisto] = useState(() => destinoDe(uploadContext, room) ? uploadContext : null);
  const [inicial, setInicial] = useState<Partial<Metadata>>(() => destinoDe(uploadContext, room) ?? {});
  const [pendiente, setPendiente] = useState<ClassroomCreationContext | null>(null);
  const [kind, setKind] = useState<MaterialKind>('FILE');
  const [borrador, setBorrador] = useState<Metadata | null>(null);
  const [file, setFile] = useState<FileState | null>(null);
  const [written, setWritten] = useState<WrittenSource>();
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [publicado, setPublicado] = useState(false);
  const confirmar = useConfirmar();
  const operation = useRef(false);
  const writable = room.role === 'teacher' && !room.archived;
  const draft: Metadata = borrador ?? { ...emptyMaterial, ...inicial };
  const sucio = Boolean(borrador || file || written);

  // Un destino nuevo no pisa lo que ya se escribió: primero pregunta. Se ajusta al renderizar.
  if (uploadContext && uploadContext !== visto && writable) {
    const destino = destinoDe(uploadContext, room);
    if (destino) {
      setVisto(uploadContext);
      if (sucio || busy) setPendiente(uploadContext); else setInicial(destino);
    }
  }
  const avisarDestino = useEffectEvent(() => onUploadContextConsumed?.());
  useEffect(() => { if (visto && !pendiente) avisarDestino(); }, [visto, pendiente]);

  async function run(task: () => Promise<void>) {
    if (operation.current) return;
    operation.current = true;
    setBusy(true);
    setError('');
    try { await task(); } catch (problema) { setError((problema as Error).message); } finally {
      operation.current = false;
      setBusy(false);
    }
  }
  const anotar = (next: FileState) => kind === 'FILE' ? setFile(actual => actual?.id === next.id ? next : actual)
    : setWritten(actual => actual?.file.id === next.id ? { ...actual, file: next } : actual);
  const activo = kind === 'FILE' ? file : written?.file;
  useRevisionArchivo({ api, file: activo, activa: active && !busy, onEstado: next => { if (!operation.current) { anotar(next); setError(''); } },
    onFalla: () => setError('No pudimos consultar el archivo. Podés volver a consultar la revisión.') });

  const subir = (selected: File) => run(async () => {
    setFile(null);
    const next = await api.upload(room.id, selected);
    setFile(next);
    setBorrador(actual => {
      const base = actual ?? { ...emptyMaterial, ...inicial };
      return base.title.trim() ? actual : { ...base, title: (next.name ?? selected.name).replace(/\.[^.]+$/, '').slice(0, 200) };
    });
  });
  async function documentoEscrito(metadata: Metadata) {
    const body = metadata.body ?? '';
    if (!body.trim()) throw new Error('Escribí el contenido del apunte.');
    // La misma regla de caracteres que aplica el servidor: frenar acá evita subir un documento que rechazaría.
    if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u.test(`${metadata.title}${body}`))
      throw new Error('El apunte tiene caracteres invisibles que no se pueden guardar. Borralos y volvé a intentar.');
    const snapshot = JSON.stringify([metadata.title, body]);
    if (written?.snapshot === snapshot) return written.file;
    const next = await api.upload(room.id, textDocument(metadata.title, body));
    setWritten({ file: next, snapshot });
    return next;
  }
  const actualizar = async () => { await Promise.all([reload(), refresh?.()]); onUploadClose?.(); };
  const publicar = (metadata: Metadata) => run(async () => {
    const source = kind === 'FILE' ? file : await documentoEscrito(metadata);
    if (!source?.ready) throw new Error('El archivo debe aprobar la revisión antes de publicar el material.');
    await api.change(room.id, room.revision, { action: 'publish', fileId: source.id, ...metadata, contentKind: kind });
    setPublicado(true);
    onPublished?.();
    try { await actualizar(); } catch {
      setError('El material se publicó. No pudimos actualizar el aula; podés reintentar sin volver a publicar.');
    }
  });
  const cerrar = () => {
    if (busy) return;
    if (publicado || !sucio) { onUploadClose?.(); return; }
    confirmar.preguntar({ titulo: 'Descartar el material sin publicar', confirmar: 'Descartar material',
      mensaje: 'Los cambios de este formulario se pierden si salís. El material todavía no se publicó.' }, () => onUploadClose?.());
  };

  if (!active) return null;
  if (!writable) return <Dialogo titulo="No podés publicar material" onClose={() => onUploadClose?.()} pie={<Boton onClick={() => onUploadClose?.()}>Cerrar</Boton>}>
    <p>No podés publicar material en esta aula con tus permisos actuales.</p></Dialogo>;
  if (publicado) return <Dialogo titulo="Material publicado" onClose={cerrar} pie={<>
    <Boton variante="plano" disabled={busy} onClick={cerrar}>Cerrar</Boton>
    <Boton variante="primario" ocupado={busy} onClick={() => void run(actualizar)}>Actualizar y cerrar</Boton>
  </>}>
    <p role="status">El material ya está publicado en el aula.</p>
    {error ? <Nota tono="error">{error}</Nota> : null}
  </Dialogo>;
  const blocked = kind === 'FILE' && !file?.ready;
  return <>
    <Dialogo ancho titulo="Subir material" sub={`A la biblioteca de «${room.name}»`} cerrarAfuera={!sucio} onClose={cerrar} pie={<>
      <Boton variante="plano" disabled={busy} onClick={cerrar}>Cancelar</Boton>
      <Boton variante="primario" type="submit" form={id} ocupado={busy} disabled={blocked || materialIncompleto(draft, kind)}>Publicar material</Boton>
    </>}>
      <Segmentado etiqueta="Qué querés compartir" clase="fmr-mat-seg" disabled={busy} valor={kind} onElegir={next => { setKind(next); setError(''); }} opciones={[
        { valor: 'FILE', contenido: <><FoxmindIcon name="upload" />Un archivo</> },
        { valor: 'TEXT', contenido: <><FoxmindIcon name="edit" />Un apunte escrito</> }]} />
      {error ? <Nota tono="error">{error}</Nota> : null}
      {kind === 'FILE' ? <ZonaSubida id={`${id}-archivo`} etiqueta="Archivo del material" alta={!file && !busy} disabled={busy}
        titulo={busy && !file ? 'Subiendo el archivo…' : file ? 'Arrastrá otro archivo para reemplazarlo' : 'Arrastrá el archivo acá'}
        ayuda="PDF, Word y PowerPoint hasta 20 MB · imágenes, Excel y ZIP hasta 50 MB" accept={formatos} maxBytes={50_000_000}
        onArchivos={([selected]) => void subir(selected!)} onRechazo={([rechazado]) => setError(motivos[rechazado!.motivo])} /> : null}
      {activo ? <ArchivoElegido file={activo} busy={busy} onConsultar={() => void run(async () => anotar(await api.fileStatus(activo.id)))} /> : null}
      <MaterialForm id={id} api={api} room={room} draft={draft} kind={kind} busy={busy} blocked={blocked}
        oculto={kind === 'FILE' && !file && !busy && !borrador} onDraft={setBorrador} onSave={publicar} />
    </Dialogo>
    {pendiente ? <Dialogo titulo="Cambiar el destino del material" onClose={() => setPendiente(null)} pie={<>
      <Boton disabled={busy} onClick={() => setPendiente(null)}>Conservar el formulario abierto</Boton>
      <Boton variante="primario" disabled={busy} onClick={() => { setInicial(destinoDe(pendiente, room) ?? {}); setBorrador(null); setPendiente(null); }}>Cambiar destino</Boton>
    </>}>
      <p>Ya tenés un material sin publicar. Si cambiás el destino, se descartan los datos que escribiste en el formulario.</p>
    </Dialogo> : null}
    {confirmar.dialogo}
  </>;
}
