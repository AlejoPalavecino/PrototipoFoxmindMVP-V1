'use client';
import { useEffect, useState } from 'react';
import { Boton, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import type { ProgressSharingClient } from '../api/study-http.ts';

export type StudySharingReminderProps = { client: ProgressSharingClient; folderId: string; onOpen: () => void };

const seenKey = (folderId: string) => `foxmind:fmr-estudio-s-sharing-reminder:${folderId}`;
function seen(folderId: string) {
  try { return window.localStorage.getItem(seenKey(folderId)) === '1'; } catch { return true; }
}
function remember(folderId: string) {
  try { window.localStorage.setItem(seenKey(folderId), '1'); } catch { /* sin almacenamiento, el recordatorio no vuelve en esta vista */ }
}

/**
 * D5: se recuerda una sola vez, cuando aparece el primer tema en «Te está costando», que se puede compartir
 * con el docente. Sólo si la carpeta todavía no comparte. Sin presión: no compartir no tiene consecuencias.
 */
export function StudySharingReminder({ client, folderId, onOpen }: StudySharingReminderProps) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || seen(folderId)) return;
    const controller = new AbortController();
    void client.progressSharing(folderId, controller.signal).then(({ sharing }) => {
      if (controller.signal.aborted) return;
      if (sharing) remember(folderId);
      else setVisible(true);
    }).catch(() => undefined);
    return () => controller.abort();
  }, [client, folderId]);
  if (!visible) return null;
  const close = () => { remember(folderId); setVisible(false); };
  return (
    <Nota tono="info" como="div" rol="note">
      <p>Si querés, tu docente puede ver qué temas te cuestan para reforzarlos en clase. Es opcional y lo decidís vos.</p>
      <div className="fmr-acc">
        <Boton tamano="ch" onClick={() => { close(); onOpen(); }}>Ver qué se comparte</Boton>
        <Boton tamano="ch" variante="plano" onClick={close}>No, gracias</Boton>
      </div>
    </Nota>
  );
}
