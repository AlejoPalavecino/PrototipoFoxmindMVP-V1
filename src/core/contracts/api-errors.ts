import { isRecord } from '../domain/shared/record.ts';

/**
 * P2 of the 2026-12-13 audit: the one catalog of API error codes and the status each one answers with.
 * Codes were never renamed to build it: it is the union of the hosts' own tables, which already agreed with each other,
 * plus METHOD_NOT_ALLOWED, which the classrooms host writes directly.
 * `tests/api-error-catalog.test.mjs` keeps every host table equal to this catalog.
 *
 * Known exception, kept as it was: the classrooms host answers an unknown route with 404 and a wrong method with 405,
 * both with `INVALID_INPUT`.
 */
export const API_ERROR_STATUS = {
  AI_INPUT_LIMIT: 400, EMPTY_CONTENT: 400, INVALID_INPUT: 400, INVALID_UPLOAD: 400, LINK_INVALID: 400,
  AUTH_REQUIRED: 401, AUTHENTICATION_FAILED: 401,
  ACCOUNT_DELETION_PENDING: 403, CSRF_INVALID: 403, EMAIL_VERIFICATION_REQUIRED: 403, FORBIDDEN: 403, ORIGIN_NOT_ALLOWED: 403,
  INVITATION_BATCH_NOT_FOUND: 404, NOT_FOUND: 404,
  METHOD_NOT_ALLOWED: 405,
  REQUEST_TIMEOUT: 408,
  ACCOUNT_DELETION_BLOCKED: 409, CONFLICT: 409, EMAIL_ALREADY_VERIFIED: 409, EMPTY_ANSWERS: 409, ENROLLMENT_UNAVAILABLE: 409,
  FILE_NOT_READY: 409, QUOTA_EXCEEDED: 409, SOURCE_UNAVAILABLE: 409, UPLOAD_CONFLICT: 409,
  FILE_TOO_LARGE: 413, PAYLOAD_TOO_LARGE: 413, REQUEST_TOO_LARGE: 413, RESPONSE_TOO_LARGE: 413,
  FILE_TYPE_NOT_ALLOWED: 415, MEDIA_TYPE_UNSUPPORTED: 415,
  FILE_REJECTED: 422, PREVIEW_UNAVAILABLE: 422, VALIDATION_ERROR: 422,
  AI_BUDGET_EXCEEDED: 429, AI_GLOBAL_DAILY_BUDGET_EXCEEDED: 429, AI_MONTHLY_BUDGET_EXCEEDED: 429, AI_RATE_LIMITED: 429,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
  AI_BUSY: 503, AI_UNAVAILABLE: 503, SERVICE_UNAVAILABLE: 503,
  AI_TIMEOUT: 504,
} as const satisfies Readonly<Record<string, number>>;

export type ApiErrorCode = keyof typeof API_ERROR_STATUS;

/** The error body every API host writes (P1): `details` carries anything else, `quota` stays duplicated for one version. */
export interface ApiErrorBody {
  error: { code: string; requestId: string; details?: Readonly<Record<string, unknown>>; quota?: unknown };
}

/**
 * The `details` of an API error body, or undefined. During the version that keeps `error.quota`, a body without
 * `details.quota` still yields it, so clients can read `details` alone already.
 */
export function apiErrorDetails(body: unknown): Readonly<Record<string, unknown>> | undefined {
  if (!isRecord(body) || !isRecord(body.error)) return undefined;
  const { details, quota } = body.error;
  const base = isRecord(details) ? details : undefined;
  if (quota === undefined || (base && 'quota' in base)) return base;
  return { ...base, quota };
}
