import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../hooks/useCart";
import { CartDrawer } from "./CartDrawer";

export function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const closeDrawer = useCallback(() => setCartOpen(false), []);
  const location = useLocation();
  const { token, role } = useAuth();
  const cart = useCart();
  useEffect(() => { setMenuOpen(false); setCartOpen(false); window.scrollTo({ top: 0, behavior: "auto" }); }, [location.pathname, location.search]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setMenuOpen(false); };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, []);
  const count = cart.data?.items.reduce((sum, item) => sum + item.quantity, 0) || 0;
  return <>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header className="site-header"><div className="container header-inner">
      <Link className="brand" to="/" aria-label="Corebyte home"><img src="/assets/logos/logo-compact.svg" alt="Corebyte" width="178" height="44" /></Link>
      <nav className={`site-nav${menuOpen ? " is-open" : ""}`} id="main-navigation" aria-label="Main navigation">
        <NavLink to="/" end>Home</NavLink><NavLink to="/products">Products</NavLink>
        <Link to="/products?category=HARDWARE">Hardware</Link><Link to="/products?category=PERIPHERALS">Peripherals</Link>
      </nav>
      <div className="header-actions">
        {role === "ADMIN" && <Link className="header-link" to="/admin">Admin</Link>}
        <Link className="header-link" to={token ? "/profile" : "/login"}>{token ? "My account" : "Sign in"}</Link>
        <button type="button" className="cart-link" aria-label={`Open cart preview${count ? `, ${count} items` : ""}`} onClick={() => setCartOpen(true)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2 11h11l2-8H6M8 20h.01M18 20h.01" /></svg>{count > 0 && <span className="cart-count">{count > 99 ? "99+" : count}</span>}
        </button>
        <button className="menu-toggle" type="button" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-controls="main-navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(value => !value)}><span /><span /><span /></button>
      </div>
    </div></header>
    <main id="main-content"><Outlet /></main>
    <footer className="site-footer"><div className="container footer-inner">
      <Link to="/" className="footer-brand"><img src="/assets/logos/logo-horizontal.svg" alt="Corebyte — Hardware, Peripherals, Gaming" width="240" height="48" /></Link>
      <p>Hardware. Peripherals. Gaming.</p>
      <nav aria-label="Footer navigation"><Link to="/">Home</Link><Link to="/products">Products</Link><Link to="/orders">My orders</Link></nav>
    </div><div className="container footer-bottom">© {new Date().getFullYear()} Corebyte. All rights reserved.</div></footer>
    <CartDrawer open={cartOpen} onClose={closeDrawer} />
  </>;
}
