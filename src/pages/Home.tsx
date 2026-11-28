import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { ProductCard } from "../components/ProductCard";
import { ErrorState, Loading } from "../components/State";
import { CATEGORIES, type StorefrontCategory } from "../types/models";
const categories: { id: StorefrontCategory; icon: string }[] = [
  { id: "HARDWARE", icon: "cpu" }, { id: "GRAPHICS_CARDS", icon: "graphics-card" },
  { id: "PERIPHERALS", icon: "headset" }, { id: "MONITORS", icon: "monitor" },
  { id: "GAMING", icon: "game-controller" },
];
export default function Home() {
  const featured = useQuery({ queryKey: ["featured"], queryFn: ({ signal }) => api.products({ page: 0, size: 4 }, signal) });
  return <>
    <section className="hero"><div className="container hero-inner">
      <div className="hero-copy"><span className="eyebrow">HARDWARE / PERIPHERALS / GAMING</span>
        <h1>Performance for<br /><em>your setup.</em></h1>
        <p>Real components, clear specifications and the tools to build a setup that works for you.</p>
        <Link className="button button-primary" to="/products">Browse products <span aria-hidden="true">→</span></Link>
      </div><div className="hero-media"><img src="/assets/images/hero-pc.webp" alt="Desktop gaming PC with blue lighting" fetchPriority="high" /></div>
    </div></section>
    <section className="categories container" aria-labelledby="categories-heading"><div className="section-heading"><h2 id="categories-heading">Shop by category</h2><Link className="text-link" to="/products">View all products →</Link></div>
      <div className="category-grid">{categories.map(c => <Link className="category" key={c.id} to={`/products?category=${c.id}`}><img src={`/assets/icons/${c.icon}.svg`} alt="" width="36" height="36" /><span>{CATEGORIES[c.id]}</span></Link>)}</div>
    </section>
    <section className="featured container" aria-labelledby="featured-heading"><div className="section-heading"><div><span className="eyebrow">COREBYTE SELECTION</span><h2 id="featured-heading">Featured hardware</h2></div><Link className="text-link" to="/products">Explore catalog →</Link></div>
      {featured.isPending ? <Loading label="Loading featured products..." /> : featured.isError ? <ErrorState error={featured.error} onRetry={() => void featured.refetch()} /> : featured.data.content.length ?
        <div className="product-grid">{featured.data.content.map(product => <ProductCard key={product.id} product={product} />)}</div> :
        <div className="empty-state"><h2>New products are on the way</h2><p>The catalog will appear once an administrator adds inventory.</p></div>}
    </section>
  </>;
}
