import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useToast } from "../context/ToastContext";
import { ProductImage } from "../components/ProductImage";
import { ErrorState, Loading } from "../components/State";
import { api } from "../lib/api";
import { money } from "../lib/format";
import { CATEGORIES, type Product, type ProductCategory, type ProductInput } from "../types/models";
const defaults: ProductInput = { name: "", description: "", price: 0, stock: 0, imageUrl: "", category: "HARDWARE" };
export default function Admin() {
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<ProductInput>({ ...defaults });
  const [error, setError] = useState("");
  const toast = useToast(); const client = useQueryClient();
  const products = useQuery({ queryKey: ["admin-products", page], queryFn: ({ signal }) => api.products({ page, size: 12, sort: "name,asc" }, signal) });
  async function refresh() { await Promise.all([client.invalidateQueries({ queryKey: ["admin-products"] }), client.invalidateQueries({ queryKey: ["catalog"] }), client.invalidateQueries({ queryKey: ["featured"] })]); }
  const save = useMutation({ mutationFn: ({ input, id }: { input: ProductInput; id?: string }) => api.saveProduct(input, id), onSuccess: refresh });
  const remove = useMutation({ mutationFn: api.deleteProduct, onSuccess: refresh });
  function edit(product: Product) {
    setEditing(product.id);
    setForm({ name: product.name, description: product.description, price: product.price, stock: product.stock, imageUrl: product.imageUrl, category: product.category });
    setError(""); window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function reset() { setForm({ ...defaults }); setEditing(null); setError(""); }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError("");
    if (!form.name.trim() || !form.description.trim() || !form.imageUrl.trim()) return setError("Complete every product field.");
    if (!Number.isFinite(form.price) || form.price <= 0 || form.price > 99_999_999.99 || !Number.isInteger(form.stock) || form.stock < 0) return setError("Enter a valid price and nonnegative integer stock.");
    try { await save.mutateAsync({ input: { ...form, name: form.name.trim(), description: form.description.trim(), imageUrl: form.imageUrl.trim() }, id: editing || undefined });
      toast(editing ? "Product updated." : "Product created."); reset(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save product."); }
  }
  async function deleteItem(product: Product) {
    if (!window.confirm(`Delete ${product.name}? Products linked to orders or carts cannot be deleted.`)) return;
    try { await remove.mutateAsync(product.id); toast("Product deleted."); if (editing === product.id) reset(); }
    catch (cause) { toast(cause instanceof Error ? cause.message : "Unable to delete product."); }
  }
  const updateField = (field: keyof ProductInput, value: string) => setForm(prev => ({ ...prev, [field]: field === "price" || field === "stock" ? Number(value) : value }));
  return <><section className="page-head"><div className="container"><span className="eyebrow">COREBYTE MANAGEMENT</span><h1>Product administration</h1><p>Manage catalog items and inventory. Restricted to administrator accounts.</p></div></section>
    <div className="container page-content"><div className="admin-layout">
      <section className="panel"><h2>{editing ? "Edit product" : "Add a product"}</h2><form className="form-stack" onSubmit={e => void submit(e)}>
        <label htmlFor="admin-name">Name</label><input id="admin-name" required maxLength={300} value={form.name} onChange={e => updateField("name", e.target.value)} />
        <label htmlFor="admin-description">Description</label><textarea id="admin-description" rows={4} required maxLength={1000} value={form.description} onChange={e => updateField("description", e.target.value)} />
        <label htmlFor="admin-category">Category</label><select id="admin-category" value={form.category} onChange={e => updateField("category", e.target.value)}>
          {(Object.keys(CATEGORIES) as ProductCategory[]).map(cat => <option key={cat} value={cat}>{CATEGORIES[cat]}</option>)}
        </select>
        <div className="admin-fields"><div><label htmlFor="admin-price">Price (BRL)</label><input id="admin-price" type="number" min="0.01" step="0.01" required value={form.price} onChange={e => updateField("price", e.target.value)} /></div>
          <div><label htmlFor="admin-stock">Inventory</label><input id="admin-stock" type="number" min="0" step="1" required value={form.stock} onChange={e => updateField("stock", e.target.value)} /></div></div>
        <label htmlFor="admin-image">Image URL</label><input id="admin-image" type="url" required maxLength={2048} value={form.imageUrl} onChange={e => updateField("imageUrl", e.target.value)} placeholder="https://..." />
        {error && <p className="form-feedback" role="alert">{error}</p>}
        <button className="button button-primary full" type="submit" disabled={save.isPending}>{save.isPending ? "Saving..." : editing ? "Save changes" : "Create product"}</button>
        {editing && <button className="button button-outline full" type="button" onClick={reset}>Cancel edit</button>}
      </form></section>
      <section className="panel"><div className="section-heading"><h2>Catalog inventory</h2><span className="muted">{products.data?.totalElements ?? "—"} items</span></div>
        {products.isPending ? <Loading label="Loading inventory..." /> : products.isError ? <ErrorState error={products.error} onRetry={() => void products.refetch()} /> : !products.data.content.length ? <p className="status-text">No products added yet.</p> :
          <div className="admin-products">{products.data.content.map(product => <div className="admin-row" key={product.id}>
            <ProductImage src={product.imageUrl} alt={product.name} /><div className="admin-row-content"><strong>{product.name}</strong><small>{money(product.price)} · {product.stock} in stock · {CATEGORIES[product.category]}</small></div>
            <div className="admin-row-actions"><button className="button button-outline" onClick={() => edit(product)}>Edit</button><button className="button button-danger" disabled={remove.isPending} onClick={() => void deleteItem(product)}>Delete</button></div>
          </div>)}</div>}
        {products.data && products.data.totalPages > 1 && <div className="pagination"><button className="button button-outline" disabled={!page} onClick={() => setPage(p => p - 1)}>Previous</button><span>{page + 1} / {products.data.totalPages}</span><button className="button button-outline" disabled={page + 1 >= products.data.totalPages} onClick={() => setPage(p => p + 1)}>Next</button></div>}
        <p className="field-note">The public catalog uses the same products. Existing products may need a category assigned manually. <Link to="/products">View storefront</Link></p>
      </section>
    </div></div>
  </>;
}
