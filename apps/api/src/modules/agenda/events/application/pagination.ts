import { AgendaError, type AgendaPage, type AgendaRange } from '../../../../../../../src/core/domain/agenda/index.ts';

type Item = AgendaPage['items'][number];
/**
 * P4 (2026-12-13 audit): encodes the cursor of an Agenda page. The API injects one that signs it with `pageCursors`
 * (`infrastructure/page-cursor.ts`); `read` throws on anything it did not sign. The unsigned default is only for
 * services built without the API configuration, such as direct test wiring.
 */
export interface AgendaCursorCodec { sign(value: [string, string]): string; read(token: string): unknown }
export const unsignedAgendaCursors: AgendaCursorCodec = {
  sign: value => Buffer.from(JSON.stringify(value)).toString('base64url'),
  read: token => {
    if (!/^[A-Za-z0-9_-]{1,4096}$/.test(token)) throw new Error();
    return JSON.parse(Buffer.from(token, 'base64url').toString('utf8'));
  },
};
function key(item: Item): string {
  return item.kind === 'PRIVATE_EVENT'
    ? `${item.startAt ?? `${item.startDate}T00:00:00.000Z`}|${item.kind}|${item.occurrenceId}`
    : `${item.deadlineAt}|${item.kind}|${item.id}`;
}
export function pageItems(items: Item[], range: AgendaRange, owner: string, cursor: string | null,
  codec: AgendaCursorCodec = unsignedAgendaCursors) {
  const scope = JSON.stringify([owner, range.startDate, range.endDateExclusive, range.timeZone]);
  let after = '';
  if (cursor !== null) {
    try {
      if (typeof cursor !== 'string') throw new Error();
      const decoded = codec.read(cursor);
      if (!Array.isArray(decoded) || decoded.length !== 2 || decoded[0] !== scope || typeof decoded[1] !== 'string') throw new Error();
      after = decoded[1];
    } catch { throw new AgendaError('INVALID_INPUT'); }
  }
  const ordered = items.sort((a, b) => key(a).localeCompare(key(b))).filter(item => key(item) > after);
  const page = ordered.slice(0, 200);
  const nextCursor = ordered.length > 200
    ? codec.sign([scope, key(page[199])]) : null;
  return { items: page, nextCursor };
}
