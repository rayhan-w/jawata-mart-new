import { OrderDetail } from '../../../../components/admin';
export default async function Page({ params }) { const { id } = await params; return <OrderDetail id={id} />; }
