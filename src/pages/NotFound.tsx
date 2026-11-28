import { Link } from "react-router-dom";
export default function NotFound() {
  return <div className="container page-content"><section className="empty-state"><span className="eyebrow">404 / NOT FOUND</span><h1>That page doesn't exist.</h1><p>Check the address or return to the Corebyte storefront.</p><Link className="button button-primary" to="/">Back to home</Link></section></div>;
}
