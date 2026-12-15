import type { PageCursorSigner } from '../../../../platform/pagination/signed-page-cursor.ts';
import { AgendaError } from '../../../../../../../src/core/domain/agenda/index.ts';
import type { AgendaCursorCodec } from '../application/pagination.ts';

/** P4: Agenda cursors signed with the identity `pageCursors`, so a client cannot forge or edit one. */
export function signedAgendaCursors(cursors: PageCursorSigner): AgendaCursorCodec {
  const fail = (): never => { throw new AgendaError('INVALID_INPUT'); };
  return {
    sign: value => cursors.sign('agenda-cursor-v1:', value),
    read: token => cursors.read('agenda-cursor-v1:', token, fail),
  };
}
