import type { SqlTransaction } from '../../../../../../../src/core/contracts/sql.ts';

/** Agenda step of the account erasure (S8, C): the person's own events are personal space and are deleted. */
export const agendaErasureStep = {
  name: 'agenda',
  async run(tx: SqlTransaction, account: { readonly id: string }): Promise<'DONE'> {
    await tx.query('DELETE FROM agenda_events WHERE owner_id=$1::uuid', account.id);
    return 'DONE';
  },
};
