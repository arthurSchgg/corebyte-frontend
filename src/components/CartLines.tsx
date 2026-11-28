import { Link } from "react-router-dom";
import type { CartItem } from "../types/models";
import { money } from "../lib/format";
import { ProductImage } from "./ProductImage";
export function CartLines({ items, updating, onQuantity, onRemove }: { items: CartItem[]; updating?: boolean; onQuantity?: (item: CartItem, quantity: number) => void; onRemove?: (item: CartItem) => void }) {
  return <div className="cart-items">{items.map(item => <article className="cart-row" key={item.id}>
    <ProductImage src={item.imageUrl} alt={item.productName} />
    <div><h3><Link to={`/products/${item.productId}`}>{item.productName}</Link></h3><p>{money(item.unitPrice)} each</p>
      {onQuantity ? <label>Quantity <input type="number" aria-label={`Quantity of ${item.productName}`} min={1} step={1} defaultValue={item.quantity} key={`${item.id}-${item.quantity}`} disabled={updating} onBlur={event => { const n = Number(event.target.value); if (Number.isInteger(n) && n > 0 && n !== item.quantity) onQuantity(item, n); }} onKeyDown={event => { if (event.key === "Enter") event.currentTarget.blur(); }} /></label> : <p>Quantity: {item.quantity}</p>}
    </div>
    <aside><strong>{money(item.subtotal)}</strong>{onRemove && <button type="button" className="link-button" onClick={() => onRemove(item)} disabled={updating}>Remove</button>}</aside>
  </article>)}</div>;
}
