/**
 * P6 (2026-12-13 audit): the HTTP surface the web exposes under `/api/v1`, by proxy. Each entry is one path and the
 * methods its proxy lets through; every other method on that path answers 405, and paths outside the list answer 404.
 * tests/api-routes-parity.test.mjs drives each proxy with these paths and every method, so a proxy that gains or loses
 * a route or a method no longer matches the manifest.
 *
 * Plain data: `src/core/contracts` is read by the web and the API, so this file imports nothing. Parameters are typed
 * placeholders:
 * - `{id}`: a UUID;
 * - `{date}`: a calendar date, `YYYY-MM-DD`;
 * - `{notification}`: a notification id, a UUID or a projected id;
 * - `{index}`: a batch item, 0 to 49;
 * - `{citation}`: a citation, `c1`, `c2`…
 *
 * The API decides its routes in code, module by module; this manifest describes the web side. Query strings and bodies
 * are the API's rules (F2) and are not part of it.
 */
export type ApiMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type ApiRoute = readonly [path: string, methods: readonly ApiMethod[]];
export type ApiProxy = 'identity' | 'agenda' | 'ai-quota' | 'home' | 'files' | 'classrooms' | 'foxy' | 'study';

const G = ['GET'] as const, P = ['POST'] as const, GP = ['GET', 'POST'] as const;
const HOME_MODULES = ['pending', 'review', 'feedback', 'agenda', 'queries', 'materials', 'classrooms', 'drafts', 'submitted', 'study'];
const c = (path: string, methods: readonly ApiMethod[]): ApiRoute => [`/classrooms${path}`, methods];
const f = (path: string, methods: readonly ApiMethod[]): ApiRoute => [`/foxy-ai${path}`, methods];
const s = (path: string, methods: readonly ApiMethod[]): ApiRoute => [`/study-folders${path}`, methods];

export const API_ROUTES: Readonly<Record<ApiProxy, readonly ApiRoute[]>> = {
  identity: [
    ['/auth/session', G], ['/auth/csrf', G], ['/auth/register', P], ['/auth/login', P], ['/auth/logout', P],
    ['/auth/email-verification/confirm', P], ['/auth/email-verification/resend', P],
    ['/auth/password-recovery/request', P], ['/auth/password-recovery/confirm', P],
    ['/account', ['GET', 'PATCH']], ['/account/password', P],
    // Account deletion (S8, C): the API answers 404 while ACCOUNT_DELETION_ENABLED is off.
    ['/account/deletion', P], ['/auth/account-deletion/cancel', P],
  ],
  agenda: [
    ['/agenda', G], ['/agenda/upcoming', G], ['/agenda/open', P],
    ['/agenda/events/{id}', ['GET', 'PUT', 'PATCH', 'DELETE']],
    ['/agenda/events/{id}/occurrences/{date}', ['PATCH', 'DELETE']],
  ],
  'ai-quota': [['/ai-quota', G], ['/ai-quota/events', G]],
  home: [['/home', G], ...HOME_MODULES.map((module): ApiRoute => [`/home/modules/${module}`, G])],
  files: [['/files', P], ['/files/usage', G], ['/files/{id}', G], ['/files/{id}/content', ['GET', 'PUT']]],
  classrooms: [
    c('', G), c('/search', G), c('/teacher-support', G),
    c('/drafts', GP), c('/drafts/{id}', ['GET', 'PATCH', 'DELETE']), c('/drafts/{id}/publish', P),
    c('/drafts/{id}/curriculum-extractions', P), c('/drafts/{id}/curriculum-extractions/{id}', G),
    c('/drafts/{id}/curriculum-extractions/{id}/retry', P), c('/drafts/{id}/curriculum-extractions/{id}/apply', P),
    c('/codes/preview', P), c('/codes/confirm', P),
    c('/invitations', G), c('/invitations/{id}/accept', P), c('/invitations/{id}/decline', P),
    c('/notifications', G), c('/notifications/page', G), c('/notifications/read-all', P),
    c('/notifications/{notification}/read', P), c('/notifications/{notification}/unread', P), c('/notifications/{notification}/open', P),
    c('/{id}', G), c('/{id}/settings', ['PATCH']), c('/{id}/archive', P), c('/{id}/code', P), c('/{id}/leave', P),
    c('/{id}/members', G), c('/{id}/history', G), c('/{id}/members/{id}', G), c('/{id}/members/{id}/remove', P),
    c('/{id}/progress', G), c('/{id}/members/{id}/progress', G), c('/{id}/members/{id}/ai-summary', GP),
    c('/{id}/members/{id}/support', G), c('/{id}/members/{id}/support/evidence/{id}', G),
    c('/{id}/members/{id}/support/writing', GP), c('/{id}/members/{id}/support/writing/evidence/{id}', G),
    c('/{id}/invitations', GP), c('/{id}/invitations/batch', P), c('/{id}/invitations/batch/{id}', G),
    c('/{id}/invitations/batch/{id}/{index}', P), c('/{id}/invitations/{id}/revoke', P),
    c('/{id}/plan', P), c('/{id}/library', GP), c('/{id}/wall', GP), c('/{id}/wall/{id}', G), c('/{id}/wall/{id}/replies', G),
    c('/{id}/activity-generations', GP), c('/{id}/activity-generations/sources', G), c('/{id}/activity-generations/{id}', G),
    c('/{id}/activity-generations/{id}/apply', P), c('/{id}/activity-generations/{id}/regenerate', P),
    c('/{id}/activities', GP), c('/{id}/activities/deadline', P),
    c('/{id}/activities/{id}', G), c('/{id}/activities/{id}/preview', G),
    c('/{id}/activities/{id}/session', G), c('/{id}/activities/{id}/eligibility', G), c('/{id}/activities/{id}/start', P),
    c('/{id}/activities/{id}/authorize-first', P), c('/{id}/activities/{id}/reopen', P),
    c('/{id}/activities/{id}/history', G), c('/{id}/activities/{id}/history-submissions', G),
    c('/{id}/activities/{id}/submissions', G),
    c('/{id}/attempts/{id}/history', G), c('/{id}/attempts/{id}/receipt', G), c('/{id}/attempts/{id}/result', G),
    c('/{id}/attempts/{id}/grading', GP), c('/{id}/attempts/{id}/grading-ai', GP),
    c('/{id}/attempts/{id}/grading-ai/{id}/apply', P), c('/{id}/attempts/{id}/grading-ai/{id}/discard', P),
    c('/{id}/attempts/{id}/publish-grade', P), c('/{id}/attempts/{id}/grade-corrections', GP),
    c('/{id}/attempts/{id}/transfer', P), c('/{id}/attempts/{id}/attachments-remove', P),
    c('/{id}/attempts/{id}/answer', P), c('/{id}/attempts/{id}/submit-answers', P),
    c('/{id}/attempts/{id}/practical-response', P), c('/{id}/attempts/{id}/submit-practical', P),
  ],
  foxy: [
    f('/capabilities', G), f('/creations', G), f('/conversations', GP), f('/conversations/{id}', ['GET', 'PATCH', 'DELETE']),
    f('/conversations/{id}/curriculum', G), f('/conversations/{id}/sources', G),
    f('/conversations/{id}/turns', GP), f('/conversations/{id}/turns/{id}', G), f('/conversations/{id}/turns/{id}/cancel', P),
    f('/conversations/{id}/turns/{id}/resource', P), f('/conversations/{id}/turns/{id}/citations', G),
    f('/conversations/{id}/turns/{id}/citations/{citation}/file', G),
    f('/conversations/{id}/visuals', GP), f('/conversations/{id}/visuals/{id}', G), f('/conversations/{id}/visuals/{id}/cancel', P),
    f('/assets/{id}', G), f('/assets/{id}/editorial', ['PATCH']), f('/assets/{id}/file', G), f('/assets/{id}/publications', GP),
    f('/resources/{id}', ['GET', 'PATCH']), f('/resources/{id}/activity-draft', P), f('/resources/{id}/publications', GP),
    f('/publications/{id}', G), f('/publications/{id}/file', G), f('/publications/{id}/management', G),
    f('/publications/{id}/confirm', P), f('/publications/{id}/retry', P), f('/publications/{id}/discard', P),
  ],
  study: [
    s('', GP), s('/{id}', ['GET', 'PATCH']), s('/{id}/commands', P),
    s('/{id}/uploads', P), s('/{id}/uploads/{id}', ['GET', 'PUT']), s('/{id}/uploads/{id}/file', G),
    s('/{id}/images/{id}', G), s('/{id}/docx-preview/{id}', G), s('/{id}/chat-previews/{id}', G),
    s('/{id}/progress-sharing', ['GET', 'PUT', 'DELETE']), s('/{id}/shared-strategy', ['GET', 'PUT']), s('/{id}/shared-strategy/{id}', ['DELETE']),
    s('/reminders', G), s('/reminders/{id}/read', P), s('/classroom-plans/{id}', G),
    ['/chat-attachments/teacher/{id}', G], ['/chat-attachments/teacher/{id}/{id}', ['PUT', 'DELETE']],
    ['/chat-attachments/teacher/{id}/{id}/file', G],
    ['/chat-attachments/student/{id}/{id}', G], ['/chat-attachments/student/{id}/{id}/{id}', ['PUT', 'DELETE']],
  ],
};
