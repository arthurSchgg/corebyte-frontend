import { type FormEvent, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import { ProductCard } from "../components/ProductCard";
import { Empty, ErrorState, Loading } from "../components/State";
import { CATEGORIES, type ProductCategory } from "../types/models";
const categoryCodes = Object.keys(CATEGORIES) as ProductCategory[];
const categoryOptions = categoryCodes.map(value => ({ value, label: CATEGORIES[value] }));
const sorting = [{value:"id,asc",label:"Newest catalog order"},{value:"price,asc",label:"Lowest price"},{value:"price,desc",label:"Highest price"},{value:"name,asc",label:"Name: A–Z"}];
export default function Catalog() {
  const [params, setParams] = useSearchParams();
  const category = categoryCodes.includes(params.get("category") as ProductCategory) ? params.get("category") as ProductCategory : "";
  const q = params.get("q") || "";
  const page = Math.max(0, Number.parseInt(params.get("page") || "0", 10) || 0);
  const sort = sorting.some(x => x.value === params.get("sort")) ? params.get("sort")! : "id,asc";
  const [draft, setDraft] = useState(q);
  const [inStockOnly, setInStockOnly] = useState(false);
  useEffect(() => { setDraft(q); }, [q]);
  function update(next: Record<string, string>) {
    const updated = new URLSearchParams(params);
    for (const [name, value] of Object.entries(next)) { if (value && !(name === "page" && value === "0")) updated.set(name, value); else updated.delete(name); }
    setParams(updated);
  }
  const catalog = useQuery({ queryKey: ["catalog", { page, category, q, sort }], queryFn: ({ signal }) => api.products({ page, size: 12, category, q, sort }, signal), placeholderData: previous => previous });
  const items = inStockOnly ? catalog.data?.content.filter(item => item.stock > 0) : catalog.data?.content;
  function onSearch(event: FormEvent) { event.preventDefault(); update({ q: draft.trim(), page: "0" }); }
  const title = category ? CATEGORIES[category] : "Hardware & peripherals";
  return <>
    <section className="page-head"><div className="container"><span className="eyebrow">COREBYTE CATALOG</span><h1>{title}</h1><p>Explore real products and current Corebyte stock.</p></div></section>
    <div className="container page-content">
      <form className="search-bar" onSubmit={onSearch} role="search"><label htmlFor="product-query">Search products</label>
        <div className="search-line"><input id="product-query" type="search" placeholder="Search a product name" value={draft} onChange={e => setDraft(e.target.value)} maxLength={150} />
          <button className="button button-primary" type="submit">Search</button><button className="button button-outline" type="button" onClick={() => { setDraft(""); update({ q:"", page:"0" }); }}>Clear</button></div>
      </form>
      <div className="toolbar catalog-toolbar"><div className="catalog-toolbar-heading"><strong>{catalog.data?.totalElements ?? "—"} products</strong> <span className="muted">{category ? `· ${title}` : "· All categories"}</span></div>
        <div className="toolbar-controls">
          <label className="toolbar-label">Category <select value={category} onChange={e => update({ category:e.target.value, page:"0" })}><option value="">All categories</option>{categoryOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}</select></label>
          <label className="toolbar-label">Sort by <select value={sort} onChange={e => update({ sort:e.target.value, page:"0" })}>{sorting.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}</select></label>
          <label className="inline-check"><input type="checkbox" checked={inStockOnly} onChange={e => setInStockOnly(e.target.checked)} /> In stock on this page</label>
        </div>
      </div>
      {catalog.isPending ? <Loading label="Loading products..." /> : catalog.isError ? <ErrorState error={catalog.error} onRetry={() => void catalog.refetch()} /> : !items?.length ?
        <Empty title="No products in this selection" message="Try a different category or search term." href="/products" action="All products" /> :
        <div className="product-grid">{items.map(product => <ProductCard key={product.id} product={product} />)}</div>}
      {catalog.data && catalog.data.totalPages > 1 && <div className="pagination"><button className="button button-outline" disabled={page === 0} onClick={() => update({ page: String(page - 1) })}>Previous</button>
        <span>Page {page + 1} of {catalog.data.totalPages}</span><button className="button button-outline" disabled={page + 1 >= catalog.data.totalPages} onClick={() => update({ page: String(page + 1) })}>Next</button></div>}
      <p className="field-note page-footnote">Prices and stock come from Corebyte. External retailers are shown separately on product detail pages. <Link to="/">Back to home</Link></p>
    </div>
  </>;
}
