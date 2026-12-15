/**
 * P4 of the 2026-12-13 audit: the one shape of a page of results. `nextCursor` is opaque and signed by the API, or null
 * on the last page. Lists add their own fields (Agenda its `serverTime`, Home its `status` and `totalItems`).
 */
export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}
