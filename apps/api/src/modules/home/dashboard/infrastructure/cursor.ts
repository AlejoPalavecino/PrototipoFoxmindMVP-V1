import { randomBytes } from 'node:crypto';
import { HomeError, type HomePageQuery } from '../../../../../../../src/core/domain/home/home.ts';
import { type HomeActor } from '../../../../../../../src/core/domain/home/ports.ts';
import { pageCursorSigner, type PageCursorSigner } from '../../../../platform/pagination/signed-page-cursor.ts';

/**
 * P4 (2026-12-13 audit): the API signs Home cursors with `pageCursors` from the identity configuration, so a cursor
 * survives a restart and works on any instance. Only a read built without that signer (direct test wiring) falls back to
 * one with a key of this process, as every Home cursor did before.
 */
const processSigner = pageCursorSigner(randomBytes(32));
const namespace = 'home-cursor-v1:';
export function pageOrder(query: HomePageQuery): 'asc' | 'desc' {
  return query.order ?? (['feedback', 'queries', 'materials'].includes(query.module) ? 'desc' : 'asc');
}
function scope(actor: HomeActor, query: HomePageQuery) { return [actor.userId, query.module, query.timeZone, pageOrder(query)]; }
const invalid = (): never => { throw new HomeError('INVALID_INPUT'); };
export function readCursor(actor: HomeActor, query: HomePageQuery, cursors: PageCursorSigner = processSigner): string {
  if (query.cursor === null) return '';
  try {
    const decoded = cursors.read(namespace, query.cursor, invalid);
    if (!Array.isArray(decoded) || decoded.length !== 5 || JSON.stringify(decoded.slice(0, 4)) !== JSON.stringify(scope(actor, query))
      || typeof decoded[4] !== 'string' || decoded[4].length > 600) return invalid();
    return decoded[4];
  } catch { return invalid(); }
}
export function nextCursor(actor: HomeActor, query: HomePageQuery, sortKey: string, cursors: PageCursorSigner = processSigner): string {
  return cursors.sign(namespace, [...scope(actor, query), sortKey]);
}
