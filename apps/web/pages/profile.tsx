import type { GetServerSidePropsContext } from 'next';
import { AccountScreen } from '../src/screens/identity-screen';
import { accountPageProps } from '../src/application/server/account-page';
/** Account deletion (S8, C) is offered only when the web runs with ACCOUNT_DELETION_ENABLED=true, like the API. Desde el corte 13b vive en Mi perfil. */
export async function getServerSideProps(context: GetServerSidePropsContext) {
  const page = await accountPageProps(context);
  return { props: { ...page.props, accountDeletion: process.env.ACCOUNT_DELETION_ENABLED === 'true' } };
}
export default function Profile({ accountDeletion }: { accountDeletion: boolean }) { return <AccountScreen view="profile" accountDeletion={accountDeletion} />; }
