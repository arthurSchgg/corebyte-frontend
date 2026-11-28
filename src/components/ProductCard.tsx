import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useCartActions } from "../hooks/useCart";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { money } from "../lib/format";
import { CATEGORIES, type Product } from "../types/models";
import { ProductImage } from "./ProductImage";
export function ProductCard({ product }: { product: Product }) {
  const { token } = useAuth();
  const { add } = useCartActions();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);
  const count = Math.max(0, product.stock);
  async function addItem() {
    if (!token) return navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
    setBusy(true);
    try { await add.mutateAsync({ productId: product.id, quantity: 1 }); toast(`${product.name} added to your cart.`); }
    catch (error) { toast(error instanceof Error ? error.message : "Couldn't add product."); }
    finally { setBusy(false); }
  }
  return <article className="product-card">
    <Link className="product-card-link" to={`/products/${product.id}`}>
      <div className="product-visual"><ProductImage src={product.imageUrl} alt={product.name} /></div>
      <div className="product-body"><span className="product-type">{(CATEGORIES[product.category] || "Corebyte catalog").toUpperCase()}</span><h3>{product.name}</h3></div>
    </Link>
    <div className="product-body product-card-bottom"><div className="product-price">{money(product.price)}</div>
      <p className={`product-stock${count === 0 ? " out" : ""}`}>{count ? `${count} in stock` : "Out of stock"}</p>
      <div className="product-actions"><button type="button" className="button button-primary" disabled={!count || busy} onClick={() => void addItem()}>{busy ? "Adding..." : "Add to cart"}</button><Link className="button button-outline" to={`/products/${product.id}`}>Details</Link></div>
    </div>
  </article>;
}
