import { useCallback, useEffect, useRef, useState } from 'react';
import type { GradingAiJob, GradingAiReviewOperations } from '../model/grading-operations.ts';

/** Mientras Foxy corrige, la tarjeta vuelve a consultar cada tanto sin que el docente tenga que recargar. */
export const consultaMientrasCorrige = 4000;
const corriendo = (job: GradingAiJob | null) => job?.state === 'QUEUED' || job?.state === 'RUNNING';

/**
 * AU-1 y AT-16: «Corregir con Foxy» a pedido. Una propuesta vigente por entrega: se pide de nuevo después de usarla,
 * descartarla o si falló. Cada acción lleva su requestId, que se conserva si la red falla para que el reintento no
 * cree un segundo pedido.
 */
export function useCorregirConFoxy({ operations, revision, onApplied, onBusyChange }: {
  operations: GradingAiReviewOperations; revision: string; onApplied: (result: unknown) => Promise<void>;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [job, setJob] = useState<GradingAiJob | null>(null);
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [confirm, setConfirm] = useState<'apply' | 'discard' | null>(null);
  const pedido = useRef<string | null>(null), decision = useRef<string | null>(null);
  const show = useCallback((next: GradingAiJob | null) => { setJob(next); setError(''); setLoading(false); }, []);
  const load = useCallback((signal?: AbortSignal) => operations.load(signal).then(next => { if (!signal?.aborted) show(next); }), [operations, show]);
  useEffect(() => {
    const controller = new AbortController();
    operations.load(controller.signal).then(next => { if (!controller.signal.aborted) show(next); },
      e => { if (!controller.signal.aborted) { setError((e as Error).message); setLoading(false); } });
    return () => controller.abort();
  }, [operations, show]);
  useEffect(() => {
    if (!corriendo(job)) return;
    const controller = new AbortController();
    const timer = setTimeout(() => operations.load(controller.signal).then(next => { if (!controller.signal.aborted) show(next); }, () => {}),
      consultaMientrasCorrige);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [job, operations, show]);

  async function step(action: () => Promise<void>) {
    setBusy(true); onBusyChange?.(true); setError('');
    try { await action(); } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); onBusyChange?.(false); }
  }
  const request = () => step(async () => {
    pedido.current ??= crypto.randomUUID();
    const next = await operations.request({ requestId: pedido.current, revision });
    pedido.current = null; setJob(next);
  });
  const decide = (action: 'apply' | 'discard') => step(async () => {
    if (!job?.id || job.state !== 'READY' || !job.proposal || !job.snapshotHash) return;
    decision.current ??= crypto.randomUUID();
    const result = action === 'apply'
      ? await operations.apply(job.id, { requestId: decision.current, revision, snapshotHash: job.snapshotHash, proposal: job.proposal })
      : await operations.discard(job.id, { requestId: decision.current, revision });
    decision.current = null; setConfirm(null);
    setJob({ ...job, state: action === 'apply' ? 'APPLIED' : 'DISCARDED', proposal: null });
    if (action === 'apply') await onApplied(result);
  });
  const refresh = () => { setLoading(true); void load().catch(e => { setError((e as Error).message); setLoading(false); }); };
  return { job, loading, busy, error, confirm, setConfirm, request, decide, refresh, running: corriendo(job) };
}
