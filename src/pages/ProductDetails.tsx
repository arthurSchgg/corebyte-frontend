import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useCartActions } from "../hooks/useCart";
import { api } from "../lib/api";
import { money, safeUrl } from "../lib/format";
import { CATEGORIES } from "../types/models";
import { ProductImage } from "../components/ProductImage";
import { ErrorState, Loading } from "../components/State";
function Offers({ id }: { id: string }) {
  const [enabled, setEnabled] = useState(false);
  const { token } = useAuth();
  const offers = useQuery({ queryKey: ["offers", id], queryFn: ({ signal }) => api.offers(id, signal), enabled: enabled && Boolean(token), staleTime: 60_000, retry: false });
  return <section className="offers-section"><div className="section-heading"><div><span className="eyebrow">EXTERNAL MARKETPLACE</span><h2>Compare prices at other stores</h2></div></div>
    <p className="muted">Offers are independent of Corebyte. Stock, price and checkout at those stores are handled by each retailer.</p>
    {!token ? <p className="notice">Sign in to compare external offers. <Link to="/login">Sign in</Link></p> : <button className="button button-outline" type="button" disabled={offers.isFetching} onClick={() => { if (!enabled) setEnabled(true); else void offers.refetch(); }}>{offers.isFetching ? "Searching..." : "Find live offers"}</button>}
    {enabled && offers.isError && <ErrorState error={offers.error} onRetry={() => void offers.refetch()} />}
    {offers.data && <><p className="field-note">{offers.data.notice || `Results provided by ${offers.data.provider}.`} Verify the exact model, shipping, stock and final price on each store's site.</p>
      {!offers.data.offers.length ? <p className="status-text">No external offers found.</p> : <div className="offer-list">{offers.data.offers.map((offer, index) => {
        const link = safeUrl(offer.offerUrl);
        return <article className="offer-row" key={`${offer.merchant}-${index}`}><div><span className="product-type">{offer.merchant}</span><h3>{offer.title}</h3><strong>{money(Number(offer.price), offer.currency || "BRL")}</strong></div>
          {link ? <a className="button button-outline" href={link} target="_blank" rel="noopener noreferrer">View at store ↗</a> : <span>Link unavailable</span>}</article>;
      })}</div>}</>}
  </section>;
}
export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const toast = useToast();
  const { add } = useCartActions();
  const [quantity, setQuantity] = useState(1);
  const product = useQuery({ queryKey: ["product", id], queryFn: ({ signal }) => api.product(id!, signal), enabled: Boolean(id) });
  async function handleAdd() {
    if (!id) return;
    if (!token) return navigate(`/login?next=${encodeURIComponent(`/products/${id}`)}`);
    const stock = product.data?.stock || 0;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > stock) return toast("Select a valid quantity.");
    try { await add.mutateAsync({ productId: id, quantity }); toast("Added to your cart."); }
    catch (error) { toast(error instanceof Error ? error.message : "Couldn't add product."); }
  }
  return <><section className="page-head"><div className="container"><span className="eyebrow">COREBYTE / HARDWARE</span><h1>Product details</h1></div></section>
    <div className="container page-content"><nav className="breadcrumb" aria-label="Breadcrumb"><Link to="/">Home</Link> / <Link to="/products">Products</Link> / Details</nav>
      {product.isPending ? <Loading label="Loading product..." /> : product.isError ? <ErrorState error={product.error} onRetry={() => void product.refetch()} /> : <>
        <article className="product-detail"><div className="product-detail-image"><ProductImage src={product.data.imageUrl} alt={product.data.name} /></div>
          <div className="product-detail-info"><span className="eyebrow">{CATEGORIES[product.data.category] || "Corebyte catalog"}</span><h1>{product.data.name}</h1><p>{product.data.description}</p>
            <div className="product-detail-price">{money(product.data.price)}</div><span className={`product-stock${product.data.stock < 1 ? " out" : ""}`}>{product.data.stock > 0 ? `${product.data.stock} in stock` : "Out of stock"}</span>
            <div className="product-purchase"><div className="quantity-input"><label htmlFor="detail-quantity">Quantity</label><input id="detail-quantity" type="number" step={1} min={1} max={product.data.stock} value={quantity} onChange={e => setQuantity(Number(e.target.value))} /></div>
              <button type="button" className="button button-primary" disabled={product.data.stock < 1 || add.isPending} onClick={() => void handleAdd()}>{add.isPending ? "Adding..." : "Add to cart"}</button></div>
          </div></article><Offers id={product.data.id} />
      </>}
    </div>
  </>;
}
