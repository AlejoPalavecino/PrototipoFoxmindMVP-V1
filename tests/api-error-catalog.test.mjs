import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { API_ERROR_STATUS, apiErrorDetails } from '../src/core/contracts/api-errors.ts';

// P2 of the 2026-12-13 audit: every host keeps its own code → status table, and each entry must match the one catalog
// in src/core/contracts/api-errors.ts. A new code, or a status that drifts, fails here until the catalog says it.
const HOST_TABLES = [
  'apps/api/src/bootstrap/academic-http.ts',
  'apps/api/src/modules/agenda/events/presentation/http.ts',
  'apps/api/src/modules/files/uploads/presentation/http.ts',
  'apps/api/src/modules/foxy/presentation/http.ts',
  'apps/api/src/modules/home/dashboard/presentation/http.ts',
  'apps/api/src/modules/identity/domain/errors.ts',
  'apps/api/src/modules/study/folders/presentation/http.ts',
  'apps/api/src/modules/study/folders/presentation/uploads/http.ts',
];

function entries(text) {
  return [...text.matchAll(/\b([A-Z][A-Z0-9_]{2,}):\s*(\d{3})\b/gu)].map(([, code, status]) => [code, Number(status)]);
}

test('every host status table agrees with the API error catalog', () => {
  const drift = [];
  for (const path of HOST_TABLES) {
    const found = entries(readFileSync(path, 'utf8'));
    assert.ok(found.length > 0, `${path} still has a status table`);
    for (const [code, status] of found) {
      if (API_ERROR_STATUS[code] !== status) drift.push(`${path}: ${code} ${status} (catalog ${API_ERROR_STATUS[code] ?? 'missing'})`);
    }
  }
  assert.deepEqual(drift, []);
});

test('the parity check catches a code missing from the catalog and a status that drifts', () => {
  const found = entries("const statuses = { NOT_FOUND: 404, CONFLICT: 410, BRAND_NEW: 418 };");
  assert.deepEqual(found.filter(([code, status]) => API_ERROR_STATUS[code] !== status).map(([code]) => code), ['CONFLICT', 'BRAND_NEW']);
});

test('catalog helpers read codes and details, including the quota kept at error.quota for one version', () => {
  const quota = { availableMicrousd: 0, requiredMicrousd: 1, renewsAt: '2027-01-01T03:00:00.000Z' };
  assert.deepEqual(apiErrorDetails({ error: { code: 'X', requestId: 'r', details: { quota } } }), { quota });
  assert.deepEqual(apiErrorDetails({ error: { code: 'X', requestId: 'r', quota } }), { quota });
  assert.deepEqual(apiErrorDetails({ error: { code: 'X', requestId: 'r', details: { field: 'title' } } }), { field: 'title' });
  assert.equal(apiErrorDetails({ error: { code: 'X', requestId: 'r' } }), undefined);
  assert.equal(apiErrorDetails(null), undefined);
});
