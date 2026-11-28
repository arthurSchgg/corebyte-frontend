import { Link } from "react-router-dom";
import { useCart, useCartActions } from "../hooks/useCart";
import { useToast } from "../context/ToastContext";
import type { CartItem } from "../types/models";
import { CartLines } from "../components/CartLines";
import { Empty, ErrorState, Loading } from "../components/State";
import { money } from "../lib/format";
export default function Cart() {
  const cart = useCart(); const { update, remove } = useCartActions(); const toast = useToast();
  async function changeQuantity(item: CartItem, qty: number) {
    if (!Number.isInteger(qty) || qty < 1) return toast("Choose a positive whole number.");
    if (qty === item.quantity) return;
    try { await update.mutateAsync({ itemId: item.id, quantity: qty }); toast("Cart updated."); }
    catch (cause) { toast(cause instanceof Error ? cause.message : "Unable to update cart."); void cart.refetch(); }
  }
  async function removeItem(item: CartItem) {
    try { await remove.mutateAsync(item.id); toast("Product removed from cart."); }
    catch (cause) { toast(cause instanceof Error ? cause.message : "Unable to remove item."); }
  }
  return <><section className="page-head"><div className="container"><span className="eyebrow">YOUR SELECTION</span><h1>Shopping cart</h1><p>Review your items before placing an order.</p></div></section>
    <div className="container page-content">{cart.isPending ? <Loading label="Loading your cart..." /> : cart.isError ? <ErrorState error={cart.error} onRetry={() => void cart.refetch()} /> : !cart.data.items.length ?
      <Empty title="Your cart is empty" message="Explore the catalog and find your next upgrade." href="/products" /> :
      <div className="two-col"><CartLines items={cart.data.items} updating={update.isPending || remove.isPending} onQuantity={(item, quantity) => void changeQuantity(item, quantity)} onRemove={item => void removeItem(item)} />
        <aside className="summary-card"><h2>Order summary</h2><div className="summary-row"><span>Items</span><strong>{cart.data.items.reduce((s, item) => s + item.quantity, 0)}</strong></div>
          <div className="summary-row total"><span>Total</span><strong>{money(cart.data.total)}</strong></div>
          <Link className="button button-primary full" to="/checkout">Review order</Link><Link className="text-link" to="/products">Continue shopping</Link>
          <p className="field-note">Corebyte orders currently do not process online payment or shipping.</p></aside></div>}</div>
  </>;
}
