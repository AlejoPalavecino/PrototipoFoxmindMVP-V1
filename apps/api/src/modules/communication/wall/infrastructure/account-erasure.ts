import type { SqlTransaction } from '../../../../../../../src/core/contracts/sql.ts';

/**
 * Communication step of the account erasure (S8, C). The person's notifications go; what they wrote on classroom
 * walls stays, shown under the anonymized author «Cuenta eliminada» because names are joined from users at read time.
 */
export const communicationErasureStep = {
  name: 'communication',
  async run(tx: SqlTransaction, account: { readonly id: string }): Promise<'DONE'> {
    await tx.query('DELETE FROM notifications WHERE recipient_id=$1::uuid', account.id);
    return 'DONE';
  },
};
