import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useCart } from "../hooks/useCart";
import { api } from "../lib/api";
import { money } from "../lib/format";
import type { Order } from "../types/models";
import { CartLines } from "../components/CartLines";
import { Empty, ErrorState, Loading } from "../components/State";
const CHECKOUT_KEY = "corebyte.checkout.requestId";
function currentCheckoutKey(): string {
  let key = sessionStorage.getItem(CHECKOUT_KEY);
  if (!key) { key = crypto.randomUUID(); sessionStorage.setItem(CHECKOUT_KEY, key); }
  return key;
}
export default function Checkout() {
  const cart = useCart(); const client = useQueryClient();
  const [completed, setCompleted] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const placeOrder = useMutation({ mutationFn: api.checkout });
  async function submit() {
    if (placeOrder.isPending) return;
    setError("");
    try {
      // Keep the SAME key for a retry if the network fails after server-side completion.
      const order = await placeOrder.mutateAsync(currentCheckoutKey());
      setCompleted(order); sessionStorage.removeItem(CHECKOUT_KEY);
      await Promise.all([client.invalidateQueries({ queryKey: ["cart"] }), client.invalidateQueries({ queryKey: ["orders"] }), client.invalidateQueries({ queryKey: ["catalog"] }), client.invalidateQueries({ queryKey: ["featured"] })]);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Order could not be placed."); }
  }
  return <><section className="page-head"><div className="container"><span className="eyebrow">COREBYTE CHECKOUT</span><h1>Review your order</h1><p>Place an order for the items in your cart. No payment is taken online.</p></div></section>
    <div className="container page-content">
      {completed ? <section className="panel order-success" role="status"><span className="eyebrow">ORDER PLACED</span><h2>Your order was recorded.</h2><p>Order ID: <code>{completed.id}</code></p><p>Total: <strong>{money(completed.total)}</strong></p><p>Your cart has been cleared and the inventory updated.</p><Link className="button button-primary" to="/orders">View my orders</Link></section> :
      cart.isPending ? <Loading label="Loading checkout..." /> : cart.isError ? <ErrorState error={cart.error} onRetry={() => void cart.refetch()} /> : !cart.data.items.length ?
      <Empty title="Nothing to order" message="Your cart is empty." href="/products" /> :
      <div className="two-col"><CartLines items={cart.data.items} /><aside className="summary-card"><h2>Place order</h2><div className="summary-row total"><span>Order total</span><strong>{money(cart.data.total)}</strong></div>
        <p className="field-note">This action records your order and reserves stock by decrementing the database quantity. Payment and delivery are not provided by Corebyte at this stage.</p>
        {error && <p className="form-feedback" role="alert">{error}</p>}
        <button className="button button-primary full" type="button" disabled={placeOrder.isPending} onClick={() => void submit()}>{placeOrder.isPending ? "Placing order..." : "Place order"}</button>
        <Link className="text-link" to="/cart">Return to cart</Link></aside></div>}
    </div>
  </>;
}
