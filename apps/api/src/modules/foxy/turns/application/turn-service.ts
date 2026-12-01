import type { FoxyConversationRepositoryPort } from '../../conversations/public.ts';
import type { FoxyTurnRepositoryPort } from './ports.ts';
import type { FoxyUnitOfWork } from '../../application/ports.ts';
import { parseSendFoxyMessage } from '../../../../../../../src/core/domain/foxy/validation.ts';
import { strictObject } from '../../../../../../../src/core/domain/curriculum/plan.ts';
import { type SendFoxyMessage } from '../../../../../../../src/core/domain/foxy/foxy-ai.ts';
import type { SqlTransaction } from '../../../../../../../src/core/contracts/sql.ts';
import type { ChatAttachmentSource } from '../../../../../../../src/core/domain/foxy/grounding.ts';
import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';

type Options = { uow: FoxyUnitOfWork; conversations: FoxyConversationRepositoryPort;
  turns: FoxyTurnRepositoryPort; configuration: { enabled: boolean; model: string };
  wakeWorker?(): void;
  readPreview?(tx: SqlTransaction, ownerId: string, conversationId: string, turnId: string): Promise<string | undefined>;
  cancelPreview?(ownerId: string, conversationId: string, turnId: string): void;
  digest(text: string): string;
  attachments?(tx: SqlTransaction, ownerId: string, conversationId: string): Promise<ChatAttachmentSource[]>;
  authority: { ownedRoom(tx: SqlTransaction, owner: string, id: string): Promise<void>; activeRoom(tx: SqlTransaction, owner: string, id: string): Promise<void> };
  checkFileQuota?(snapshot: import('../../../../../../../src/core/domain/foxy/grounding.ts').FoxyGroundingSnapshot): void;
  rebuildGrounding(tx: SqlTransaction, context: import('../../../../../../../src/core/domain/foxy/foxy-ai.ts').FoxyContext, selection: import('../../../../../../../src/core/domain/foxy/foxy-ai.ts').FoxySelection): Promise<import('../../../../../../../src/core/domain/foxy/grounding.ts').FoxyGroundingSnapshot>;
};
function fail(code: 'INVALID_INPUT' | 'NOT_FOUND' | 'FORBIDDEN' | 'AI_UNAVAILABLE' | 'RESPONSE_TOO_LARGE'): never { throw Object.assign(new Error(code), { code }); }
function inputHash(input: SendFoxyMessage, digest: (text: string) => string): string {
  const data = { revision: input.revision, purpose: input.purpose, text: input.text,
    ...(input.selection.mode ? { mode: input.selection.mode } : {}), topicIds: input.selection.topicIds.map(id => id.toLowerCase()), sourceIds: input.selection.sourceIds.map(id => id.toLowerCase()) };
  return digest(JSON.stringify(data));
}
function publicTurn(turn: NonNullable<Awaited<ReturnType<Options['turns']['get']>>>) {
  const answer = turn.answer ? { schemaVersion: turn.answer.schemaVersion, title: turn.answer.title, markdown: turn.answer.markdown,
    warnings: turn.answer.warnings, missingInformation: turn.answer.missingInformation } : null;
  return { id: turn.id, sequence: turn.sequence, state: turn.state, purpose: turn.purpose, message: turn.message,
    answer, errorCode: turn.errorCode, createdAt: turn.createdAt, ...(turn.classroomSources ? { classroomSources: turn.classroomSources } : {}) };
}
const MAX_PAGE_BYTES = 2 * 1024 * 1024;
function boundedPage(turns: ReturnType<typeof publicTurn>[], limit: number) {
  const items: ReturnType<typeof publicTurn>[] = [];
  for (const turn of turns.slice(0, limit)) {
    const candidate = [...items, turn];
    const more = turns.length > candidate.length;
    const nextAfterSequence = more ? turn.sequence : null;
    if (new TextEncoder().encode(JSON.stringify({ items: candidate, nextAfterSequence })).byteLength > MAX_PAGE_BYTES) {
      if (!items.length) return fail('RESPONSE_TOO_LARGE');
      return { items, nextAfterSequence: items[items.length - 1]!.sequence };
    }
    items.push(turn);
  }
  return { items, nextAfterSequence: turns.length > items.length ? items[items.length - 1]!.sequence : null };
}
export function createFoxyTurnService(options: Options) {
  return {
    async send(request: RequestContext, conversationId: string, input: unknown) {
      const receipt = await options.uow.run(request, true, async (tx, actor) => {
        const conversation = await options.conversations.get(tx, actor.id, conversationId);
        if (!conversation) return fail('NOT_FOUND');
        if (conversation.context.kind === 'CLASSROOM') {
          await options.authority.ownedRoom(tx, actor.id, conversation.context.classroomId);
        }
        const message = parseSendFoxyMessage(input, conversation.context), hash = inputHash(message, options.digest);
        const previous = await options.turns.replay(tx, actor.id, conversationId, message.requestId, hash);
        if (previous) return previous;
        if (!options.configuration.enabled || typeof options.configuration.model !== 'string' || !options.configuration.model.trim()) return fail('AI_UNAVAILABLE');
        if (conversation.context.kind === 'CLASSROOM') await options.authority.activeRoom(tx, actor.id, conversation.context.classroomId);
        const snapshot = await options.rebuildGrounding(tx, conversation.context, message.selection);
        const attachments = await options.attachments?.(tx, actor.id, conversationId);
        if (attachments?.length) snapshot.attachments = attachments;
        options.checkFileQuota?.(snapshot);
        return options.turns.enqueue(tx, actor.id, conversationId, message, snapshot, hash,
          { model: options.configuration.model, schemaVersion: 'foxy-answer-v1' });
      });
      if (receipt.created) options.wakeWorker?.();
      return receipt;
    },
    async cancel(request: RequestContext, conversationId: string, turnId: string) {
      const result = await options.uow.run(request, true, async (tx, actor) => {
        const conversation = await options.conversations.get(tx, actor.id, conversationId);
        if (!conversation) return fail('NOT_FOUND');
        if (conversation.context.kind === 'CLASSROOM') await options.authority.ownedRoom(tx, actor.id, conversation.context.classroomId);
        const turn = await options.turns.cancel(tx, actor.id, conversationId, turnId);
        return turn ? { ownerId: actor.id, turn: publicTurn(turn) } : fail('NOT_FOUND');
      });
      if (result.turn.state === 'CANCELLED') options.cancelPreview?.(result.ownerId, conversationId, turnId);
      return result.turn;
    },
    async get(request: RequestContext, conversationId: string, turnId: string) {
      return options.uow.run(request, false, async (tx, actor) => {
        const turn = await options.turns.get(tx, actor.id, conversationId, turnId);
        if (!turn) return fail('NOT_FOUND');
        const partialMarkdown = turn.state === 'RUNNING' && turn.purpose === 'CHAT'
          ? await options.readPreview?.(tx, actor.id, conversationId, turnId) : undefined;
        return { ...publicTurn(turn), ...(partialMarkdown ? { partialMarkdown } : {}) };
      });
    },
    async list(request: RequestContext, conversationId: string, input: unknown) {
      const page = strictObject(input, ['afterSequence', 'limit']);
      if (!Number.isSafeInteger(page.afterSequence) || (page.afterSequence as number) < 0 || !Number.isSafeInteger(page.limit)
        || (page.limit as number) < 1 || (page.limit as number) > 100) return fail('INVALID_INPUT');
      const turns = await options.uow.run(request, false, async (tx, actor) => {
        if (!await options.conversations.get(tx, actor.id, conversationId)) return fail('NOT_FOUND');
        return options.turns.list(tx, actor.id, conversationId,
          { afterSequence: page.afterSequence as number, limit: (page.limit as number) + 1 });
      });
      return boundedPage(turns.map(publicTurn), page.limit as number);
    },
  };
}
