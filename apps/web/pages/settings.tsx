import type { GetServerSidePropsContext } from 'next';
import { AccountScreen } from '../src/screens/identity-screen';
import { accountPageProps } from '../src/application/server/account-page';
/** Account deletion (S8, C) is offered only when the web runs with ACCOUNT_DELETION_ENABLED=true, like the API. */
export async function getServerSideProps(context: GetServerSidePropsContext) {
  const page = await accountPageProps(context);
  return { props: { ...page.props, accountDeletion: process.env.ACCOUNT_DELETION_ENABLED === 'true' } };
}
export default function Settings({ accountDeletion }: { accountDeletion: boolean }) { return <AccountScreen view="settings" accountDeletion={accountDeletion} />; }
