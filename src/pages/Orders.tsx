import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { dateLabel, money } from "../lib/format";
import { Empty, ErrorState, Loading } from "../components/State";
export default function Orders() {
  const orders = useQuery({ queryKey: ["orders"], queryFn: ({ signal }) => api.orders(signal) });
  return <><section className="page-head"><div className="container"><span className="eyebrow">COREBYTE ACCOUNT</span><h1>My orders</h1><p>History of orders placed with Corebyte.</p></div></section>
    <div className="container page-content"><div className="breadcrumb"><Link to="/profile">My account</Link> / Orders</div>
      {orders.isPending ? <Loading label="Loading orders..." /> : orders.isError ? <ErrorState error={orders.error} onRetry={() => void orders.refetch()} /> : !orders.data.length ?
        <Empty title="No orders yet" message="Orders will appear here once you place your first one." href="/products" /> :
        <div className="order-list">{orders.data.map(order => <article className="order-card" key={order.id}>
          <div className="order-meta"><div><h2>Order {order.id.slice(0, 8).toUpperCase()}</h2><p>{dateLabel(order.createdAt)} · {order.id}</p></div><span className="order-status">{order.status}</span></div>
          {order.items.map((item, index) => <div className="order-line" key={`${item.productId}-${index}`}><span>{item.quantity} × {item.productName}</span><span>{money(item.subtotal)}</span></div>)}
          <div className="order-total"><span>Total</span><strong>{money(order.total)}</strong></div>
        </article>)}</div>}
    </div></>;
}
