import type { FileReadPort } from '../../downloads/public.ts';
import type { FileScope } from '../../custody/public.ts';
import type { UploadIntent } from '../../domain/policy.ts';
import type { view } from '../../domain/file-view.ts';
import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';

export interface FileHttpPort extends FileReadPort {
  authorizeReceive(request: RequestContext, id: string): Promise<{ expectedBytes: number }>;
  begin(request: RequestContext, scope: FileScope, intent: UploadIntent, targetId?: string | null): Promise<ReturnType<typeof view>>;
  usage(request: RequestContext, scope: FileScope): Promise<{ usedBytes: bigint; quotaBytes: bigint; availableBytes: bigint }>;
  status(request: RequestContext, id: string): Promise<ReturnType<typeof view>>;
  receive(request: RequestContext, id: string, input: Buffer): Promise<ReturnType<typeof view>>;
}
