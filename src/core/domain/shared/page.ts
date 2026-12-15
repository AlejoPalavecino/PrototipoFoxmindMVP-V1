/**
 * P4 of the 2026-12-13 audit: the one shape of a page of results. `nextCursor` is opaque and signed by the API, or null
 * on the last page. Lists add their own fields (Agenda its `serverTime`, Home its `status` and `totalItems`).
 */
export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

/** P4: the optional `?limit&cursor` of a list that used to return everything. */
export interface ListPageQuery { readonly limit: number; readonly cursor: string | null }
/** Signs and reads the opaque cursor of a list; the API injects one bound to its own key and namespace. */
export interface ListCursorCodec { sign(value: unknown): string; read(token: string): unknown }
/** Last row of a page in `ORDER BY created_at DESC, id`: the timestamp with microseconds, in UTC, and the id. */
export interface ListPosition { readonly stamp: string; readonly id: string }
export const LIST_PAGE_LIMIT = 50;

/**
 * Null when the request sends no parameter, so the list keeps its whole response byte for byte. Any other parameter,
 * a repeated one, a limit outside 1–50 or an empty or oversized cursor is rejected.
 */
export function parseListPageQuery(params: URLSearchParams, invalid: () => never): ListPageQuery | null {
  const keys = [...params.keys()];
  if (keys.length === 0) return null;
  if (keys.some(key => !['limit', 'cursor'].includes(key) || params.getAll(key).length !== 1)) return invalid();
  const limit = params.get('limit'), cursor = params.get('cursor');
  if (limit !== null && (!/^[1-9][0-9]*$/.test(limit) || Number(limit) > LIST_PAGE_LIMIT)) return invalid();
  if (cursor !== null && (!cursor || cursor.length > 2048)) return invalid();
  return { limit: limit === null ? LIST_PAGE_LIMIT : Number(limit), cursor };
}

/** Reads a cursor that must belong to `scope` (the person, and the list it was issued for). */
export function readListPosition(codec: ListCursorCodec, token: string, scope: readonly unknown[], invalid: () => never): ListPosition {
  let value: unknown;
  try { value = codec.read(token); } catch { return invalid(); }
  if (!Array.isArray(value) || value.length !== scope.length + 2 || JSON.stringify(value.slice(0, scope.length)) !== JSON.stringify(scope))
    return invalid();
  const [stamp, id] = value.slice(scope.length);
  if (typeof stamp !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{6}Z$/.test(stamp)
    || typeof id !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return invalid();
  return { stamp, id };
}

/** Cuts the `limit + 1` rows read for a page and signs the cursor of the next one, or null on the last page. */
export function cutListPage<R extends { page_stamp: string; id: string }>(codec: ListCursorCodec, scope: readonly unknown[],
  rows: readonly R[], limit: number): { rows: R[]; nextCursor: string | null } {
  const page = rows.slice(0, limit), last = page[page.length - 1];
  return { rows: page, nextCursor: rows.length > limit && last ? codec.sign([...scope, last.page_stamp, last.id]) : null };
}
