import { SUBMISSION_RECEIVED_AT, type RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';

/** Server-only timestamps. Client headers/body fields never participate in receipt attribution. */
/** Called on the original IncomingMessage only after its complete JSON body arrives. */
export function captureSubmissionReceipt(request: RequestContext): Date {
  request[SUBMISSION_RECEIVED_AT] ??= Date.now();
  return new Date(request[SUBMISSION_RECEIVED_AT]);
}

/** Direct domain callers capture at method entry; production HTTP already recorded the completed-body receipt. */
export function submissionReceipt(request: RequestContext): Date {
  if (!request || typeof request !== 'object') throw new Error('A server request is required.');
  return captureSubmissionReceipt(request);
}
