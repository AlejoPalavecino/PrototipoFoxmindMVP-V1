import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';
export interface FileReadPort {
  read(request: RequestContext, id: string, mode?: 'download' | 'preview'): Promise<{ bytes: Uint8Array; headers: Record<string, string> }>;
}
