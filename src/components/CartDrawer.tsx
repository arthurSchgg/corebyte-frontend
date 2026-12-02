import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../hooks/useCart";
import { money } from "../lib/format";
import { ProductImage } from "./ProductImage";
import { Empty, ErrorState, Loading } from "./State";

export function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const { token } = useAuth();
  const cart = useCart();
  useEffect(() => {
    if (!open) return;
    const focusBefore = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.classList.add("drawer-open");
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab" || !dialog.current) return;
      const focusable = [...dialog.current.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input:not([disabled])')];
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.body.classList.remove("drawer-open"); document.removeEventListener("keydown", onKey); focusBefore?.focus(); };
  }, [open, onClose]);
  if (!open) return null;
  return <>
    <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />
    <aside ref={dialog} className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-drawer-title">
      <div className="drawer-heading"><h2 id="cart-drawer-title">Your cart</h2><button ref={closeRef} className="drawer-close" onClick={onClose} aria-label="Close shopping cart">×</button></div>
      <div className="drawer-body">
        {!token ? <Empty title="Sign in to see your cart" message="Your saved items appear after login." href="/login" action="Sign in" />
          : cart.isLoading ? <Loading label="Loading your cart..." />
          : cart.isError ? <ErrorState error={cart.error} onRetry={() => void cart.refetch()} />
          : !cart.data?.items.length ? <Empty title="Your cart is empty" message="Find your next upgrade in the catalog." href="/products" />
          : cart.data.items.map(item => <div className="drawer-item" key={item.id}>
            <ProductImage src={item.imageUrl} alt={item.productName} />
            <div><strong>{item.productName}</strong><small>{item.quantity} × {money(item.unitPrice)}</small></div>
          </div>)}
      </div>
      <div className="drawer-footer">
        {token && <div className="drawer-total"><span>Total</span><strong>{money(cart.data?.total ?? 0)}</strong></div>}
        <Link className="button button-outline full" to="/cart" onClick={onClose}>View cart</Link>
        {token && Boolean(cart.data?.items.length) && <Link className="button button-primary full" to="/checkout" onClick={onClose}>Review order</Link>}
      </div>
    </aside>
  </>;
}
