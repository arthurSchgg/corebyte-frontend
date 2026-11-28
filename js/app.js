import { api, ApiError } from "./api.js";
import { getToken, isLoggedIn, login, logout, requireLogin, safeNext, tokenRole } from "./auth.js";

const page = document.body.dataset.page || "home";
const inPages = page !== "home";
const pageRoot = inPages ? "./" : "./pages/";
const assetRoot = inPages ? "../assets/" : "./assets/";
const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const checkoutStore = "corebyte.checkout";
const CATEGORY_LABELS = Object.freeze({
  HARDWARE: "Hardware",
  GRAPHICS_CARDS: "Graphics cards",
  PERIPHERALS: "Peripherals",
  MONITORS: "Monitors",
  GAMING: "Gaming",
  UNCATEGORIZED: "Other hardware"
});
function categoryLabel(code) {
  return CATEGORY_LABELS[code] || "Corebyte catalog";
}

let lastCart = null;

function node(tag, className = "", text = "") {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== "") element.textContent = String(text);
  return element;
}

function clear(container) { container?.replaceChildren(); }
function text(id, value) { const target = document.getElementById(id); if (target) target.textContent = value; }
function formatPrice(value) { return money.format(Number(value) || 0); }
function quantity(value) { return Math.max(0, Math.floor(Number(value) || 0)); }
function dateLabel(value) { const d = new Date(value); return isNaN(d.getTime()) ? String(value || "") : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }); }
function showMessage(target, message, success = false) {
  const el = typeof target === "string" ? document.getElementById(target) : target;
  if (!el) return;
  el.textContent = message;
  el.classList.toggle("good", success);
}
function safeImage(url) {
  try {
    const parsed = new URL(url, location.href);
    if (["https:", "http:"].includes(parsed.protocol)) return parsed.href;
  } catch { /* invalid URL */ }
  return `${assetRoot}logos/icon-symbol.svg`;
}
function productImage(url, alt) {
  const image = node("img");
  image.src = safeImage(url);
  image.alt = alt;
  image.loading = "lazy";
  image.onerror = () => { image.onerror = null; image.src = `${assetRoot}logos/icon-symbol.svg`; };
  return image;
}
function emptyBox(title, description, href, label) {
  const wrapper = node("div", "empty-state");
  wrapper.append(node("h2", "", title), node("p", "", description));
  if (href && label) {
    const link = node("a", "", label);
    link.href = href;
    wrapper.append(link);
  }
  return wrapper;
}
function errorBox(message) { return emptyBox("Couldn't load this information", message); }
function toast(message) {
  let target = document.getElementById("site-toast");
  if (!target) { target = node("div", "toast"); target.id = "site-toast"; target.setAttribute("role", "status"); target.setAttribute("aria-live", "polite"); document.body.append(target); }
  target.textContent = message;
  target.hidden = false;
  // No timer needed: the message stays readable until the next action or page change.
}
function setBusy(button, busy, label) {
  if (!button) return;
  button.disabled = busy;
  if (busy) { button.dataset.oldText = button.textContent; button.textContent = label || "Working..."; }
  else if (button.dataset.oldText) { button.textContent = button.dataset.oldText; delete button.dataset.oldText; }
}
function goLogin() {
  const next = location.pathname + location.search;
  location.href = `${pageRoot}login.html?next=${encodeURIComponent(next)}`;
}

// The cart preview is intentionally kept in this file: no UI framework or extra module.
async function refreshCartBadge() {
  const link = document.querySelector(".cart-link");
  if (!link || !isLoggedIn()) return;
  try {
    lastCart = cartData(await getCartOrEmpty());
    const count = lastCart.items.reduce((sum, item) => sum + quantity(item.quantity), 0);
    let badge = link.querySelector(".cart-count");
    if (!badge) { badge = node("span", "cart-count"); link.append(badge); }
    badge.textContent = count > 99 ? "99+" : String(count);
    badge.hidden = count === 0;
  } catch { /* Cart preview is optional; the cart page reports real errors. */ }
}

function setupCartPreview() {
  const link = document.querySelector(".cart-link");
  if (!link) return;
  const backdrop = node("div", "drawer-backdrop");
  backdrop.hidden = true;
  const drawer = node("aside", "cart-drawer");
  drawer.hidden = true;
  drawer.id = "cart-preview";
  drawer.setAttribute("role", "dialog");
  drawer.setAttribute("aria-modal", "true");
  drawer.setAttribute("aria-labelledby", "cart-preview-title");
  const heading = node("div", "drawer-heading");
  const title = node("h2", "", "Your cart"); title.id = "cart-preview-title";
  const close = node("button", "drawer-close", "×");
  close.type = "button"; close.setAttribute("aria-label", "Close cart preview");
  heading.append(title, close);
  const content = node("div", "drawer-body");
  content.append(node("p", "status-text", "Loading your cart..."));
  const footer = node("div", "drawer-footer");
  drawer.append(heading, content, footer);
  document.body.append(backdrop, drawer);
  let previousFocus = null;
  function dismiss() {
    if (drawer.hidden) return;
    backdrop.hidden = drawer.hidden = true;
    document.body.classList.remove("drawer-open");
    previousFocus?.focus();
  }
  close.addEventListener("click", dismiss);
  backdrop.addEventListener("click", dismiss);
  document.addEventListener("keydown", (event) => {
    if (drawer.hidden) return;
    if (event.key === "Escape") return dismiss();
    if (event.key !== "Tab") return;
    const focusable = [...drawer.querySelectorAll('button:not([disabled]),a[href],input:not([disabled])')];
    const first = focusable[0], last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  });
  link.setAttribute("aria-label", "Preview shopping cart");
  link.setAttribute("aria-haspopup", "dialog");
  link.setAttribute("aria-controls", drawer.id);
  link.addEventListener("click", async (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (!isLoggedIn()) return goLogin();
    previousFocus = document.activeElement;
    backdrop.hidden = drawer.hidden = false;
    document.body.classList.add("drawer-open");
    content.replaceChildren(node("p", "status-text", "Loading your cart..."));
    footer.replaceChildren();
    close.focus();
    try {
      const cart = cartData(await getCartOrEmpty());
      lastCart = cart;
      clear(content);
      if (!cart.items.length) content.append(emptyBox("Your cart is empty", "Browse products to add your first item."));
      for (const item of cart.items) {
        const row = node("div", "drawer-item");
        row.append(productImage(item.imageUrl,item.productName));
        const info = node("div");
        info.append(node("strong", "", item.productName), node("small", "", `${item.quantity} × ${formatPrice(item.unitPrice)}`));
        row.append(info);content.append(row);
      }
      const summary = node("div", "drawer-total");
      summary.append(node("span", "", "Total"), node("strong", "", formatPrice(cart.total)));
      const view = node("a", "button button-outline full", "View cart"); view.href = `${pageRoot}cart.html`;
      footer.append(summary,view);
      if (cart.items.length) {
        const checkout = node("a", "button button-primary full", "Place order");
        checkout.href = `${pageRoot}checkout.html`; footer.append(checkout);
      }
    } catch (error) { content.replaceChildren(errorBox(error.message)); }
  });
  if (isLoggedIn()) refreshCartBadge();
}

function setActiveNav() {
  const nav = document.getElementById("main-navigation");
  if (!nav) return;
  const current = page === "home" ? "index.html" : ["products", "product"].includes(page) ? "products.html" : null;
  for (const link of nav.querySelectorAll("a")) {
    link.removeAttribute("aria-current");
    if (current && link.pathname.endsWith(current)) link.setAttribute("aria-current", "page");
  }
}
function setupHeader() {
  const btn = document.getElementById("menu-toggle");
  const nav = document.getElementById("main-navigation");
  if (btn && nav) {
    const close = () => { nav.classList.remove("is-open"); btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-label", "Open menu"); };
    btn.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", String(open));
      btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  }
  const year = document.getElementById("current-year");
  if (year) year.textContent = new Date().getFullYear();
  const accountLink = document.querySelector(".header-link");
  if (accountLink && isLoggedIn()) { accountLink.href = `${pageRoot}profile.html`; accountLink.textContent = "My account"; }
  if (tokenRole() === "ADMIN") {
    const adminLink = node("a", "header-link", "Admin"); adminLink.href = `${pageRoot}admin.html`;
    document.querySelector(".header-actions")?.prepend(adminLink);
  }
  setActiveNav();
}

function productCard(product) {
  const card = node("article", "product-card");
  const link = node("a", "product-card-link");
  link.href = `${pageRoot}product.html?id=${encodeURIComponent(product.id)}`;
  const visual = node("div", "product-visual");
  visual.append(productImage(product.imageUrl, product.name));
  const body = node("div", "product-body");
  body.append(node("span", "product-type", categoryLabel(product.category).toUpperCase()), node("h3", "", product.name));
  link.append(visual, body);
  const information = node("div", "product-body");
  information.append(node("div", "product-price", formatPrice(product.price)));
  const count = quantity(product.stock);
  information.append(node("p", `product-stock${count === 0 ? " out" : ""}`, count > 0 ? `${count} in stock` : "Out of stock"));
  const actions = node("div", "product-actions");
  const add = node("button", "button button-primary", "Add to cart");
  add.type = "button";
  add.disabled = count === 0;
  add.addEventListener("click", () => addProduct(product.id, 1, add));
  const details = node("a", "button button-outline", "Details");
  details.href = link.href;
  actions.append(add, details);
  information.append(actions);
  card.append(link, information);
  return card;
}

async function addProduct(id, amount, button) {
  if (!isLoggedIn()) return goLogin();
  setBusy(button, true, "Adding...");
  try {
    await api.addToCart(id, amount);
    sessionStorage.removeItem(checkoutStore);
    await refreshCartBadge();
    toast("Product added to cart. Open the cart to review it.");
  } catch (error) {
    toast(error.message || "Couldn't add product.");
    if (error.status === 401) goLogin();
  } finally { setBusy(button, false); }
}

async function loadFeatured() {
  const list = document.getElementById("featured-products");
  if (!list) return;
  try {
    const response = await api.products(0, 4);
    clear(list);
    if (!response.content?.length) return list.append(emptyBox("No products yet", "New inventory will appear here when an administrator adds it.", `${pageRoot}products.html`, "Browse catalog"));
    response.content.forEach((p) => list.append(productCard(p)));
    const sample = document.querySelector(".sample-note");
    if (sample) sample.textContent = "Live catalog · prices and stock updated";
  } catch (error) {
    // Keep the supplied design previews visible while the API is offline.
    const sample = document.querySelector(".sample-note");
    if (sample) sample.textContent = "Visual preview · start the API to load real products";
  }
}

function initCatalog() {
  const list = document.getElementById("catalog-grid");
  const search = document.getElementById("product-search");
  const queryInput = document.getElementById("product-query");
  const category = document.getElementById("category-select");
  const sort = document.getElementById("catalog-sort");
  const onlyStock = document.getElementById("stock-only");
  const prev = document.getElementById("prev-page");
  const next = document.getElementById("next-page");
  const clearSearch = document.getElementById("clear-search");

  const allowedCategories = Object.keys(CATEGORY_LABELS);
  const url = new URL(location.href);
  category.value = allowedCategories.includes(url.searchParams.get("category"))
    ? url.searchParams.get("category") : "";
  queryInput.value = url.searchParams.get("q") || "";

  let currentPage = Math.max(0, Number.parseInt(url.searchParams.get("page") || "0", 10) || 0);
  let maxPages = 1;
  let products = [];
  let loadId = 0;

  function updateUrl() {
    const url = new URL(location.href);
    if (category.value) url.searchParams.set("category", category.value);
    else url.searchParams.delete("category");
    if (queryInput.value.trim()) url.searchParams.set("q", queryInput.value.trim());
    else url.searchParams.delete("q");
    if (currentPage) url.searchParams.set("page", String(currentPage));
    else url.searchParams.delete("page");
    history.replaceState(null, "", url.pathname + url.search);
  }

  function render() {
    clear(list);
    const visible = onlyStock.checked
      ? products.filter(p => quantity(p.stock) > 0)
      : products;
    if (!visible.length) {
      list.append(emptyBox("No products in this selection",
        "Try another category or search, or contact an administrator to classify existing products."));
    } else {
      visible.forEach(p => list.append(productCard(p)));
    }
    text("catalog-count", `${products.length} product(s) on this page`);
    text("pagination-label", `Page ${currentPage + 1} of ${maxPages}`);
    prev.disabled = currentPage === 0;
    next.disabled = currentPage + 1 >= maxPages;
    const title = category.value ? categoryLabel(category.value) : "Hardware & peripherals";
    text("catalog-heading", title);
  }

  async function load() {
    const requestId = ++loadId;
    updateUrl();
    showMessage("catalog-status", "Loading products...");
    try {
      const order = {
        "price-asc": "price,asc",
        "price-desc": "price,desc",
        name: "name,asc"
      }[sort.value] || "id,asc";

      const response = await api.products(currentPage, 12, {
        category: category.value,
        q: queryInput.value.trim(),
        sort: order
      });
      if (requestId !== loadId) return;
      products = response.content || [];
      maxPages = Math.max(1, Number(response.totalPages) || 1);
      if (currentPage >= maxPages && currentPage > 0) {
        currentPage = maxPages - 1;
        return load();
      }
      showMessage("catalog-status", "");
      render();
    } catch (error) {
      if (requestId !== loadId) return;
      products = [];
      clear(list);
      list.append(errorBox(error.message));
      showMessage("catalog-status", "");
      prev.disabled = next.disabled = true;
    }
  }

  search.addEventListener("submit", event => {
    event.preventDefault();
    currentPage = 0;
    load();
  });
  clearSearch.addEventListener("click", () => {
    queryInput.value = "";
    currentPage = 0;
    load();
  });
  category.addEventListener("change", () => {
    currentPage = 0;
    load();
  });
  sort.addEventListener("change", () => {
    currentPage = 0;
    load();
  });
  onlyStock.addEventListener("change", render);
  prev.addEventListener("click", () => {
    if (currentPage > 0) { currentPage--; load(); }
  });
  next.addEventListener("click", () => {
    if (currentPage + 1 < maxPages) { currentPage++; load(); }
  });
  load();
}


function externalOfferLink(raw) {
  try {
    const url = new URL(raw);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}

function setupExternalPrices(productId) {
  const section = document.getElementById("external-prices");
  const button = document.getElementById("load-external-offers");
  const offersGrid = document.getElementById("external-offers-grid");
  const notice = document.getElementById("external-offers-notice");
  if (!section || !button || !offersGrid || !notice) return;
  section.hidden = false;

  button.addEventListener("click", async () => {
    if (!isLoggedIn()) return goLogin();
    setBusy(button, true, "Searching...");
    showMessage("external-offers-status", "Checking Google Shopping listings...");
    clear(offersGrid);
    try {
      const result = await api.externalOffers(productId);
      const offers = Array.isArray(result.offers) ? result.offers : [];
      if (!offers.length) {
        offersGrid.append(emptyBox("No external offers found", "Try again later, or check the merchant websites directly."));
      }
      offers.forEach(offer => {
        const href = externalOfferLink(offer.offerUrl);
        if (!href) return;
        const card = node("article", "external-offer");
        if (offer.imageUrl) {
          const image = productImage(offer.imageUrl, offer.title);
          image.classList.add("external-offer-image");
          card.append(image);
        }
        const details = node("div", "external-offer-details");
        details.append(node("span", "eyebrow", offer.merchant || "External seller"));
        details.append(node("h3", "", offer.title || "External listing"));
        const price = node("strong", "external-offer-price", formatPrice(offer.price));
        const link = node("a", "button button-outline", "View listing ↗");
        link.href = href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        const controls = node("div", "external-offer-actions");
        controls.append(price, link);
        details.append(controls);
        card.append(details);
        offersGrid.append(card);
      });
      const time = result.fetchedAt ? new Date(result.fetchedAt).toLocaleString("en-GB") : "just now";
      showMessage("external-offers-status", `${offers.length} listing(s) found · checked ${time}`);
      notice.textContent = result.notice || "Prices, shipping and availability may change. Confirm the exact model at the seller.";
    } catch (error) {
      const info = error.status === 503
        ? "Live price comparison is unavailable until its provider is configured on the backend."
        : error.status === 401
          ? "Your session has expired. Sign in to compare prices."
          : error.message || "Could not retrieve external listings.";
      showMessage("external-offers-status", info);
      notice.textContent = "";
      if (error.status === 401) goLogin();
    } finally {
      setBusy(button, false);
    }
  });
}

async function initProduct() {
  const container = document.getElementById("product-detail");
  const id = new URLSearchParams(location.search).get("id");
  if (!id) return container.replaceChildren(errorBox("No product was selected."));
  try {
    const p = await api.product(id);
    clear(container);
    const detail = node("article", "product-detail");
    const media = node("div", "product-detail-image");
    media.append(productImage(p.imageUrl,p.name));
    const info = node("div", "product-detail-info");
    info.append(node("span", "eyebrow", "COREBYTE / PRODUCT"), node("h1", "", p.name), node("p", "", p.description));
    info.append(node("div", "product-detail-price", formatPrice(p.price)));
    info.append(node("span", `product-stock${quantity(p.stock) === 0 ? " out" : ""}`, p.stock > 0 ? `${p.stock} available` : "Out of stock"));
    const actions = node("div", "product-purchase");
    const inputWrap = node("div", "quantity-input");
    const label = node("label", "", "Quantity"); label.htmlFor = "product-quantity";
    const input = node("input"); Object.assign(input, { id: "product-quantity", type: "number", min: "1", max: String(p.stock), step: "1", value: "1" });
    inputWrap.append(label, input);
    const button = node("button", "button button-primary", "Add to cart"); button.type="button"; button.disabled = quantity(p.stock) === 0;
    button.addEventListener("click", () => {
      const amount = Number(input.value);
      if (!Number.isInteger(amount) || amount < 1 || amount > quantity(p.stock)) return toast("Choose a valid quantity.");
      addProduct(p.id,amount,button);
    });
    actions.append(inputWrap, button); info.append(actions); detail.append(media, info); container.append(detail);
    setupExternalPrices(p.id);
  } catch (error) { clear(container); container.append(errorBox(error.message)); }
}

function cartData(cart) { return { items: cart?.items || [], total: cart?.total ?? 0 }; }
function cartRows(items, editable, onChange) {
  const wrapper = node("div", "cart-items");
  items.forEach((item) => {
    const row = node("article", "cart-row");
    row.append(productImage(item.imageUrl,item.productName));
    const content = node("div");
    const heading = node("h3"); const link = node("a", "", item.productName);
    link.href = `./product.html?id=${encodeURIComponent(item.productId)}`; heading.append(link);
    content.append(heading, node("p", "", `${formatPrice(item.unitPrice)} each`));
    if (editable) {
      const label = node("label", "", "Quantity ");
      const input = node("input"); input.type="number"; input.min="1"; input.step="1"; input.value=String(item.quantity); input.setAttribute("aria-label", `Quantity of ${item.productName}`);
      input.addEventListener("change", () => onChange(item, Number(input.value), "update", input));
      label.append(input);content.append(label);
    } else content.append(node("p", "", `Quantity: ${item.quantity}`));
    const side = node("aside"); side.append(node("strong", "", formatPrice(item.subtotal)));
    if (editable) {
      const remove = node("button", "link-button", "Remove"); remove.type="button";
      remove.addEventListener("click", () => onChange(item, null, "remove", remove)); side.append(remove);
    }
    row.append(content,side); wrapper.append(row);
  });
  return wrapper;
}
function getCartOrEmpty() { return api.cart().catch(error => { if (error.status === 404) return { items:[], total:0 }; throw error; }); }

function initCart() {
  if (!requireLogin()) return;
  const list = document.getElementById("cart-items");
  const checkout = document.getElementById("cart-checkout-link");
  async function update(item, value, action, control) {
    if (action === "update" && (!Number.isInteger(value) || value < 1)) { toast("Quantity must be a positive whole number."); return load(); }
    control.disabled = true;
    try {
      if (action === "remove") await api.removeFromCart(item.id);
      else await api.changeQuantity(item.id,value);
      sessionStorage.removeItem(checkoutStore);
      await load();
      await refreshCartBadge();
    } catch (error) { toast(error.message); await load(); }
  }
  async function load() {
    try {
      const cart = cartData(await getCartOrEmpty());
      clear(list);
      text("cart-item-count", cart.items.reduce((n,item) => n + quantity(item.quantity),0));
      text("cart-total", formatPrice(cart.total));
      checkout.style.pointerEvents = cart.items.length ? "" : "none";
      checkout.setAttribute("aria-disabled", String(cart.items.length === 0));
      checkout.classList.toggle("disabled-link",cart.items.length === 0);
      if (!cart.items.length) list.append(emptyBox("Your cart is empty", "Products added to your cart will appear here.", "./products.html", "Explore products"));
      else list.append(...cartRows(cart.items,true,update).childNodes);
    } catch(error) { clear(list);list.append(errorBox(error.message)); }
  }
  load();
}

function fingerprint(items) { return items.map(i=>`${i.productId}:${i.quantity}`).sort().join("|"); }
function checkoutAttempt() { try { return JSON.parse(sessionStorage.getItem(checkoutStore)||"null"); } catch {return null;} }
async function initCheckout() {
  if (!requireLogin()) return;
  const list = document.getElementById("checkout-items");
  const submit = document.getElementById("checkout-submit");
  let cart = { items:[],total:0 };
  let saved = checkoutAttempt();
  try {
    cart = cartData(await getCartOrEmpty());
    clear(list);
    if (!cart.items.length) {
      if (saved?.submitted) {
        list.append(emptyBox("Confirm your last request", "Your previous order may have been placed. Retry with the same request key to get its result, without placing a duplicate."));
        text("checkout-total", formatPrice(saved.total));
        submit.textContent = "Retry confirmation";
        submit.disabled = false;
      } else list.append(emptyBox("Nothing to check out", "Add products to your cart before placing an order.", "./products.html", "Explore products"));
    } else {
      list.append(...cartRows(cart.items,false).childNodes);
      text("checkout-total", formatPrice(cart.total)); submit.disabled=false;
      if (saved && saved.fingerprint !== fingerprint(cart.items)) { saved = null; sessionStorage.removeItem(checkoutStore); }
    }
  } catch(error) { clear(list); list.append(errorBox(error.message)); }
  submit.addEventListener("click", async () => {
    if (!saved && !cart.items.length) return;
    saved ||= { key: crypto.randomUUID(), fingerprint: fingerprint(cart.items), total: cart.total, submitted:false };
    saved.submitted = true;
    sessionStorage.setItem(checkoutStore,JSON.stringify(saved));
    setBusy(submit,true,"Placing order...");
    try {
      const order = await api.checkout(saved.key);
      sessionStorage.removeItem(checkoutStore);
      await refreshCartBadge();
      showMessage("checkout-message", `Order ${order.id} placed successfully.`,true);
      clear(list);
      list.append(emptyBox("Order placed", "Your order is saved. You can view it in order history.", "./orders.html", "View my orders"));
      submit.disabled = true;
    } catch(error) { showMessage("checkout-message", `${error.message} — retry using the same key if the response was lost.`); setBusy(submit,false); }
  });
}

function initLogin() {
  const form = document.getElementById("login-form");
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); const button=form.querySelector('button[type="submit"]'); setBusy(button,true,"Signing in...");
    try { await login(document.getElementById("login-email").value.trim(),document.getElementById("login-password").value);location.replace(safeNext()); }
    catch(error){ showMessage("login-feedback",error.message);setBusy(button,false); }
  });
}
function initRegister() {
  const form=document.getElementById("register-form");
  form.addEventListener("submit",async(e)=>{
    e.preventDefault();
    if (document.getElementById("register-confirm").value !== document.getElementById("register-password").value) return showMessage("register-feedback","Passwords do not match.");
    const button=form.querySelector('button[type="submit"]');setBusy(button,true,"Creating account...");
    try { await api.register({name:document.getElementById("register-name").value.trim(),email:document.getElementById("register-email").value.trim(),password:document.getElementById("register-password").value});location.href="./login.html"; }
    catch(error){showMessage("register-feedback",error.message);setBusy(button,false);}
  });
}

async function initProfile() {
  if (!requireLogin()) return;
  const form=document.getElementById("profile-form");
  try { const p=await api.profile();document.getElementById("profile-name").value=p.name;document.getElementById("profile-email").value=p.email; }
  catch(error){showMessage("profile-feedback",error.message);}
  form.addEventListener("submit",async(e)=>{
    e.preventDefault();const btn=form.querySelector('button[type="submit"]');setBusy(btn,true,"Saving...");
    try{await api.updateProfile({name:document.getElementById("profile-name").value.trim(),email:document.getElementById("profile-email").value.trim()});showMessage("profile-feedback","Profile updated.",true);}
    catch(error){showMessage("profile-feedback",error.message);}
    finally{setBusy(btn,false);}
  });
  const password=document.getElementById("password-form");
  password.addEventListener("submit",async(e)=>{
    e.preventDefault();const btn=password.querySelector('button[type="submit"]');setBusy(btn,true,"Updating...");
    try{await api.changePassword({currentPassword:document.getElementById("password-current").value,newPassword:document.getElementById("password-new").value});logout();location.replace("./login.html");}
    catch(error){showMessage("password-feedback",error.message);setBusy(btn,false);}
  });
  document.getElementById("logout-button").addEventListener("click",()=>{logout();location.replace("../index.html");});
  document.getElementById("deactivate-button").addEventListener("click",async()=>{
    if(!confirm("Deactivate your Corebyte account? This will prevent future logins."))return;
    try{await api.deactivate();logout();location.replace("../index.html");}
    catch(error){toast(error.message);}
  });
}

async function initOrders() {
  if (!requireLogin()) return;
  const list=document.getElementById("orders-list");
  try {
    const orders=await api.orders();clear(list);
    if(!orders.length)return list.append(emptyBox("No orders yet","After checkout, your orders will appear here.","./products.html","Explore products"));
    orders.forEach(order=>{
      const card=node("article","order-card");const header=node("div","order-meta");const title=node("div");
      title.append(node("h2","",`Order #${order.id}`),node("p","",dateLabel(order.createdAt)));
      header.append(title,node("span","order-status",order.status));card.append(header);
      (order.items||[]).forEach(item=>{
        const row=node("div","order-line");row.append(node("span","",`${item.productName} × ${item.quantity}`),node("span","",formatPrice(item.subtotal)));card.append(row);
      });
      const total=node("div","order-total");total.append(node("span","","Total"),node("span","",formatPrice(order.total)));card.append(total);list.append(card);
    });
  }catch(error){clear(list);list.append(errorBox(error.message));}
}

function initAdmin() {
  if (!requireLogin()) return;
  if(tokenRole()!=="ADMIN")return showMessage("admin-gate","This page is reserved for administrators. Your account does not have admin access.");
  document.getElementById("admin-panel").hidden=false;
  const form=document.getElementById("admin-product-form");
  const list=document.getElementById("admin-products");
  const prev=document.getElementById("admin-prev"),next=document.getElementById("admin-next");
  let pageIndex=0,maxPages=1;
  const fields={id:document.getElementById("admin-product-id"),name:document.getElementById("admin-name"),description:document.getElementById("admin-description"),category:document.getElementById("admin-category"),price:document.getElementById("admin-price"),stock:document.getElementById("admin-stock"),imageUrl:document.getElementById("admin-image")};
  const reset=()=>{form.reset();fields.id.value="";text("admin-form-title","Add product");};
  document.getElementById("admin-cancel").addEventListener("click",reset);
  async function load(){
    try{
      const data=await api.products(pageIndex,10);clear(list);maxPages=Math.max(1,Number(data.totalPages)||1);
      if(!data.content.length)list.append(emptyBox("No products","Use the form to add the first product."));
      for(const p of data.content){
        const row=node("article","admin-row");row.append(productImage(p.imageUrl,p.name));
        const info=node("div","admin-row-content");info.append(node("strong","",p.name),node("small","",`${formatPrice(p.price)} · Stock: ${p.stock}`));row.append(info);
        const actions=node("div","admin-row-actions");
        const edit=node("button","button button-outline","Edit");edit.type="button";
        edit.addEventListener("click",()=>{for(const k of Object.keys(fields))fields[k].value=p[k]??"";text("admin-form-title","Edit product");window.scrollTo({top:0,behavior:"smooth"});});
        const remove=node("button","button button-danger","Delete");remove.type="button";
        remove.addEventListener("click",async()=>{
          if(!confirm(`Delete ${p.name}? Products used in carts or orders cannot be deleted.`))return;
          setBusy(remove,true,"Deleting...");
          try{await api.deleteProduct(p.id);toast("Product deleted.");load();}
          catch(error){toast(error.message);setBusy(remove,false);}
        });
        actions.append(edit,remove);row.append(actions);list.append(row);
      }
      prev.disabled=pageIndex===0;next.disabled=pageIndex+1>=maxPages;
      text("admin-page-label",`${pageIndex+1}/${maxPages}`);
    }catch(error){clear(list);list.append(errorBox(error.message));if(error.status===403)showMessage("admin-gate","Access denied by the server.");}
  }
  form.addEventListener("submit",async(e)=>{
    e.preventDefault();const btn=document.getElementById("admin-save");setBusy(btn,true,"Saving...");
    const data={name:fields.name.value.trim(),description:fields.description.value.trim(),category:fields.category.value,price:Number(fields.price.value),stock:Number(fields.stock.value),imageUrl:fields.imageUrl.value.trim()};
    if(!data.category || !Number.isInteger(data.stock)||data.stock<0||data.price<=0){showMessage("admin-feedback","Please enter a valid price and stock quantity.");setBusy(btn,false);return;}
    try{await api.saveProduct(data,fields.id.value||undefined);showMessage("admin-feedback","Product saved.",true);reset();pageIndex=0;await load();}
    catch(error){showMessage("admin-feedback",error.message);}
    finally{setBusy(btn,false);}
  });
  prev.addEventListener("click",()=>{if(pageIndex>0){pageIndex--;load();}});
  next.addEventListener("click",()=>{if(pageIndex+1<maxPages){pageIndex++;load();}});
  load();
}

window.addEventListener("corebyte:session-expired",()=>{
  toast("Your session has expired. Please sign in again.");
});
setupHeader();
setupCartPreview();
const initializers={home:loadFeatured,products:initCatalog,product:initProduct,cart:initCart,checkout:initCheckout,login:initLogin,register:initRegister,profile:initProfile,orders:initOrders,admin:initAdmin};
initializers[page]?.();
