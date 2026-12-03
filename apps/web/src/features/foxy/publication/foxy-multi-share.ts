import type { ConfirmFoxyPublication, FoxyAnyPublicationSummary, FoxyPublicationConfirmation, FoxyPublicationInspection,
  PrepareFoxyPublication, PrepareFoxyVisualPublication } from '../../../../../../src/core/domain/foxy/resource.ts';

/**
 * F3 (D3): compartir una creación en varias aulas en un paso. Reutiliza, aula por aula, la preparación y la confirmación
 * de siempre: cada aula tiene su publicación, su revisión y su recibo. Nada se publica hasta la confirmación final,
 * y un aula que falla no frena a las demás.
 */
export type ShareTarget = { classroomId: string; classroomName: string; title: string;
  unitId: string | null; unitName: string | null; topicId: string | null; topicName: string | null };
export type ShareRowState = 'PENDING' | 'PREPARING' | 'READY' | 'PUBLISHED' | 'ALREADY_PUBLISHED' | 'FAILED';
export type ShareRow = ShareTarget & {
  state: ShareRowState;
  /** Un reintento reutiliza la identidad: el servidor no duplica la preparación ni la publicación. */
  prepareRequestId: string; confirmRequestId: string;
  publicationId: string | null; publicationRevision: string | null; classroomRevision: string | null;
  materialId: string | null; error: string | null;
};
export type MultiSharePorts = {
  prepare(target: ShareTarget, requestId: string, signal: AbortSignal): Promise<{ publication: FoxyAnyPublicationSummary }>;
  inspect(id: string, signal: AbortSignal): Promise<FoxyPublicationInspection>;
  confirm(id: string, input: ConfirmFoxyPublication, signal: AbortSignal): Promise<FoxyPublicationConfirmation>;
  /** Espera entre consultas mientras el servidor arma el PDF; las pruebas la reemplazan. */
  wait?(ms: number, signal: AbortSignal): Promise<void>;
  uuid?(): string;
};

export const multiShareLimit = 20;
const pollAttempts = 45, pollInterval = 2000;
const same = (left: string, right: string) => left.toLowerCase() === right.toLowerCase();
const sleep = (ms: number, signal: AbortSignal) => new Promise<void>((resolve, reject) => {
  const timer = setTimeout(resolve, ms);
  signal.addEventListener('abort', () => { clearTimeout(timer); reject(Object.assign(new Error('ABORTED'), { code: 'ABORTED' })); }, { once: true });
});
const failureText = (error: unknown) => {
  const code = (error as { code?: string; status?: number } | null)?.code;
  if (code === 'CONFLICT' || (error as { status?: number } | null)?.status === 409) return 'El aula o la creación cambió. Volvé a preparar esta aula.';
  if (code === 'FORBIDDEN' || code === 'NOT_FOUND') return 'Ya no podés compartir en esta aula.';
  return 'No pudimos completar esta aula. Podés reintentarla.';
};

export function shareRows(targets: readonly ShareTarget[], uuid: () => string = () => crypto.randomUUID()): ShareRow[] {
  const seen = new Set<string>();
  if (!targets.length || targets.length > multiShareLimit) throw new Error('INVALID_INPUT');
  return targets.map(target => {
    if (seen.has(target.classroomId.toLowerCase()) || !target.title.trim()) throw new Error('INVALID_INPUT');
    seen.add(target.classroomId.toLowerCase());
    return { ...target, state: 'PENDING', prepareRequestId: uuid(), confirmRequestId: uuid(), publicationId: null,
      publicationRevision: null, classroomRevision: null, materialId: null, error: null };
  });
}

/** Prepara las aulas pendientes o fallidas y espera a que cada PDF quede listo para revisar. */
export async function prepareShareRows(rows: readonly ShareRow[], ports: MultiSharePorts, signal: AbortSignal, onRow: (row: ShareRow) => void) {
  const wait = ports.wait ?? sleep;
  const result: ShareRow[] = [];
  for (const original of rows) {
    if (signal.aborted) throw Object.assign(new Error('ABORTED'), { code: 'ABORTED' });
    let row = original;
    const update = (patch: Partial<ShareRow>) => { row = { ...row, ...patch }; onRow(row); };
    if (row.state !== 'PENDING' && row.state !== 'FAILED') { result.push(row); continue; }
    try {
      update({ state: 'PREPARING', error: null });
      const { publication } = await ports.prepare(row, row.prepareRequestId, signal);
      if (!same(publication.classroomId, row.classroomId)) throw new Error('INVALID_RESPONSE');
      update({ publicationId: publication.id, publicationRevision: publication.revision });
      if (publication.state === 'PUBLISHED') { update({ state: 'ALREADY_PUBLISHED' }); result.push(row); continue; }
      let settled = false;
      for (let attempt = 0; attempt < pollAttempts && !settled; attempt++) {
        const inspection = await ports.inspect(publication.id, signal);
        const current = inspection.publication;
        if (!same(current.id, publication.id) || inspection.classroomArchived) throw Object.assign(new Error('FORBIDDEN'), { code: 'FORBIDDEN' });
        if (current.state === 'READY') update({ state: 'READY', publicationRevision: current.revision, classroomRevision: inspection.classroomRevision });
        else if (current.state === 'PUBLISHED') update({ state: 'ALREADY_PUBLISHED' });
        else if (current.state !== 'PREPARING') throw new Error('NOT_READY');
        else await wait(pollInterval, signal);
        settled = current.state !== 'PREPARING';
      }
      if (!settled) throw new Error('TIMEOUT');
    } catch (error) {
      if ((error as { code?: string }).code === 'ABORTED' || signal.aborted) throw error;
      // Una nueva preparación necesita una identidad nueva: la anterior quedó asociada a esta publicación.
      update({ state: 'FAILED', error: failureText(error), prepareRequestId: ports.uuid?.() ?? crypto.randomUUID() });
    }
    result.push(row);
  }
  return result;
}

/** Confirma, después de la revisión final, cada aula lista. Un reintento usa el mismo pedido. */
export async function confirmShareRows(rows: readonly ShareRow[], ports: MultiSharePorts, signal: AbortSignal, onRow: (row: ShareRow) => void) {
  const result: ShareRow[] = [];
  for (const original of rows) {
    let row = original;
    if (row.state !== 'READY' || !row.publicationId || !row.publicationRevision || !row.classroomRevision) { result.push(row); continue; }
    try {
      const receipt = await ports.confirm(row.publicationId, { requestId: row.confirmRequestId, publicationRevision: row.publicationRevision,
        classroomRevision: row.classroomRevision, confirm: true }, signal);
      if (!same(receipt.publicationId, row.publicationId)) throw new Error('INVALID_RESPONSE');
      row = { ...row, state: 'PUBLISHED', materialId: receipt.materialId, error: null };
    } catch (error) {
      if (signal.aborted) throw error;
      const conflict = (error as { code?: string; status?: number }).code === 'CONFLICT' || (error as { status?: number }).status === 409;
      // Un conflicto pide volver a preparar el aula; un corte de red se reintenta con el mismo pedido.
      row = conflict ? { ...row, state: 'FAILED', error: failureText(error), prepareRequestId: ports.uuid?.() ?? crypto.randomUUID(), confirmRequestId: ports.uuid?.() ?? crypto.randomUUID() }
        : { ...row, error: failureText(error) };
    }
    onRow(row); result.push(row);
  }
  return result;
}

export const shareRowLabels: Readonly<Record<ShareRowState, string>> = {
  PENDING: 'Sin preparar', PREPARING: 'Preparando…', READY: 'Lista para compartir', PUBLISHED: 'Compartida',
  ALREADY_PUBLISHED: 'Ya estaba compartida', FAILED: 'No se pudo preparar',
};

type ShareApi = { loadClassroom: MultiSharePortsWithClassroom['loadClassroom']; inspect: MultiSharePorts['inspect']; confirm: MultiSharePorts['confirm'] };
export type MultiSharePortsWithClassroom = MultiSharePorts & { loadClassroom(id: string, signal: AbortSignal): Promise<import('../model/classroom-port.ts').Detail> };

/** Un texto guardado: cada aula prepara la misma revisión. */
export function textSharePorts(api: ShareApi & { prepareText(id: string, input: PrepareFoxyPublication, signal?: AbortSignal): Promise<{ publication: FoxyAnyPublicationSummary }> },
  resource: { id: string; revision: string }): MultiSharePortsWithClassroom {
  return { loadClassroom: api.loadClassroom, inspect: api.inspect, confirm: api.confirm,
    prepare: (target, requestId, signal) => api.prepareText(resource.id, { requestId, resourceRevision: resource.revision, classroomId: target.classroomId,
      title: target.title, unitId: target.unitId, topicId: target.topicId }, signal) };
}

/** Una imagen o un esquema guardado: cada aula prepara la misma revisión del archivo y de su texto editorial. */
export function visualSharePorts(api: ShareApi & { prepareVisual(id: string, input: PrepareFoxyVisualPublication, signal?: AbortSignal): Promise<{ publication: FoxyAnyPublicationSummary }> },
  asset: { id: string; revision: string; editorialRevision?: string }): MultiSharePortsWithClassroom {
  return { loadClassroom: api.loadClassroom, inspect: api.inspect, confirm: api.confirm,
    prepare: (target, requestId, signal) => api.prepareVisual(asset.id, { requestId, assetRevision: asset.revision,
      ...(asset.editorialRevision ? { editorialRevision: asset.editorialRevision } : {}), classroomId: target.classroomId,
      title: target.title, unitId: target.unitId, topicId: target.topicId }, signal) };
}
