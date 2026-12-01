import { CodedError } from '../../../../../../src/core/domain/shared/coded-error.ts';
export class PlanDocumentError extends CodedError<'AI_INPUT_LIMIT' | 'FILE_NOT_READY'> {
  constructor(code: 'AI_INPUT_LIMIT' | 'FILE_NOT_READY' = 'FILE_NOT_READY') { super(code); }
}
