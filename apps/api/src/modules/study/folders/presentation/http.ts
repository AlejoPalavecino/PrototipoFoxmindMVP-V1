import type { IncomingMessage, ServerResponse } from 'node:http';
import { readAiMonthlyQuotaRejection } from '../../../../../../../src/core/contracts/ai-quota.ts';
import { studyFail, studyObject } from '../../../../../../../src/core/domain/study/folders.ts';
import type { StudyService } from '../application/service.ts';
import type { SharedStudyStrategyService } from '../../strategies/public.ts';
import type { StudyProgressSharingService } from '../../sharing/public.ts';
import { publicError, sendJson } from '../../../../platform/http/json-response.ts';
import { JsonBodyError, readJsonBody, type JsonBodyPolicy } from '../../../../platform/http/json-body.ts';
type StudyHttpService = StudyService & { sharedStrategy: SharedStudyStrategyService; progressSharing: StudyProgressSharingService };
async function body(request: IncomingMessage, limit = 512 * 1024) {
  const value = await readJsonBody(request, { ...STUDY_BODY, limit }).catch((error: unknown) => {
    if (!(error instanceof JsonBodyError) || error.failure === 'aborted' || error.failure === 'timeout') throw error;
    return studyFail(error.failure === 'too-large' ? 'PAYLOAD_TOO_LARGE' : 'INVALID_INPUT');
  });
  return studyObject(value);
}
const STUDY_BODY: JsonBodyPolicy = { limit: 512 * 1024, mediaType: /^application\/json/i, rejectEncoding: false,
  drainRejectedMediaType: true, strictUtf8: false, timeoutMs: null, afterFailure: 'resume' };
const statuses: Record<string, number> = { AUTH_REQUIRED: 401, EMAIL_VERIFICATION_REQUIRED: 403, FORBIDDEN: 403, CSRF_INVALID: 403, ORIGIN_NOT_ALLOWED: 403, RATE_LIMITED: 429, INVALID_INPUT: 400, AI_INPUT_LIMIT:400, PAYLOAD_TOO_LARGE: 413, CONFLICT: 409, FILE_NOT_READY: 409, QUOTA_EXCEEDED: 409, EMPTY_ANSWERS: 409, SOURCE_UNAVAILABLE: 409, PREVIEW_UNAVAILABLE: 422, AI_BUSY: 503, AI_TIMEOUT: 504, AI_RATE_LIMITED: 429, AI_MONTHLY_BUDGET_EXCEEDED: 429, AI_BUDGET_EXCEEDED: 429, AI_GLOBAL_DAILY_BUDGET_EXCEEDED: 429, AI_UNAVAILABLE: 503, SERVICE_UNAVAILABLE: 503 };
const json = (res: ServerResponse, status: number, value: unknown) => sendJson(res, status, value);
/** Rutas de lo que el estudiante decide compartir con el docente: la estrategia y, desde D5, el estado de los temas. */
async function consentRoute(service: StudyHttpService, request: IncomingMessage, url: URL, sharingPath: RegExpExecArray | null, strategyPath: RegExpExecArray | null): Promise<unknown> {
    if (url.search || (request.method !== 'PUT' && (request.headers['transfer-encoding'] || Number(request.headers['content-length'] ?? '0') > 0)))
        studyFail('INVALID_INPUT');
    if (sharingPath) {
        const [, folderId] = sharingPath;
        if (request.method === 'GET') return service.progressSharing.get(request, folderId);
        if (request.method === 'PUT') return service.progressSharing.share(request, folderId, await body(request, 4 * 1024));
        if (request.method === 'DELETE') return service.progressSharing.withdraw(request, folderId);
        return studyFail('INVALID_INPUT');
    }
    const [, folderId, strategyId] = strategyPath!;
    if (!strategyId && request.method === 'GET') return service.sharedStrategy.get(request, folderId);
    if (!strategyId && request.method === 'PUT') return service.sharedStrategy.publish(request, folderId, await body(request, 16 * 1024));
    if (strategyId && request.method === 'DELETE') return service.sharedStrategy.withdraw(request, folderId, strategyId);
    return studyFail('INVALID_INPUT');
}
/** La imagen de una creación, servida aislada y, con `?mode=download`, como descarga. */
async function imageRoute(service: StudyHttpService, request: IncomingMessage, response: ServerResponse, url: URL, write: boolean, folderId: string, imageId: string) {
    const download = url.search === '?mode=download';
    if (write || url.search && !download) studyFail('INVALID_INPUT');
    const image = await service.image(request, folderId, imageId);
    if (response.destroyed || response.writableEnded) return;
    response.setHeader('Content-Type', image.mimeType);
    response.setHeader('Content-Length', image.bytes.byteLength);
    if (download) response.setHeader('Content-Disposition', `attachment; filename="imagen.${image.mimeType === 'image/png' ? 'png' : 'jpg'}"`);
    response.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    response.setHeader('Content-Security-Policy', "sandbox; default-src 'none'; frame-ancestors 'self'");
    response.end(image.bytes);
}
export function createStudyHandler(service: StudyHttpService, admit: (r: IncomingMessage, w: boolean, res: ServerResponse) => Promise<void>) { let active = 0; return (request: IncomingMessage, response: ServerResponse, next: () => void) => { let url: URL; try {
    url = new URL(request.url ?? '/', 'http://study.invalid');
}
catch {
    json(response, 400, { error: { code: 'INVALID_INPUT' } });
    return;
} const path = url.pathname.replace(/^\/api\/v1/u, ''), match = /^\/study-folders(?:\/([^/]+)(?:\/(commands)|\/docx-preview\/([^/]+)|\/images\/([^/]+)|\/chat-previews\/([^/]+))?)?\/?$/u.exec(path);
const strategyPath = /^\/study-folders\/([^/]+)\/shared-strategy(?:\/([^/]+))?$/u.exec(path);
const sharingPath = /^\/study-folders\/([^/]+)\/progress-sharing$/u.exec(path);
const planPath = /^\/study-folders\/classroom-plans\/([^/]+)$/u.exec(path);
if (!match && !strategyPath && !sharingPath && !planPath) {
    next();
    return;
} response.setHeader('Cache-Control', 'no-store'); response.setHeader('X-Content-Type-Options', 'nosniff'); if (active >= 16) {
    json(response, 503, { error: { code: 'SERVICE_UNAVAILABLE' } });
    return;
} active++; const write = request.method !== 'GET'; void (async () => { await admit(request, write, response); let result: unknown;
if (sharingPath || strategyPath) {
    json(response, 200, await consentRoute(service, request, url, sharingPath, strategyPath));
    return;
}
if (planPath) {
    if (write || url.search) studyFail('INVALID_INPUT');
    json(response, 200, await service.classroomPlan(request, planPath[1]));
    return;
}
if (!match) return;
if (match[1] && match[4]) return imageRoute(service, request, response, url, write, match[1], match[4]);
if (!match[1] && request.method === 'GET')
    result = await service.list(request);
else if (!match[1] && request.method === 'POST')
    result = await service.create(request, await body(request));
else if (match[1] && match[5] && request.method === 'GET' && !url.search)
    result = await service.chatPreview(request, match[1], match[5]);
else if (match[1] && match[3] && request.method === 'GET' && !url.search)
    result = await service.previewDocx(request, match[1], match[3]);
else if (match[1] && !match[2] && !match[3] && !match[5] && request.method === 'GET')
    result = await service.get(request, match[1]);
else if (match[1] && !match[2] && !match[3] && !match[5] && request.method === 'PATCH')
    result = await service.patch(request, match[1], await body(request));
else if (match[1] && match[2] && request.method === 'POST')
    result = await service.command(request, match[1], await body(request));
else
    studyFail('INVALID_INPUT'); json(response, 200, result); })().catch(error => {
    const { code: safe, status } = publicError(error, statuses);
    const quota = safe === 'AI_MONTHLY_BUDGET_EXCEEDED' ? readAiMonthlyQuotaRejection(error?.quota) : undefined;
    json(response, status, { error: { code: safe, ...(quota ? { quota } : {}) } });
}).finally(() => { active--; }); }; }
