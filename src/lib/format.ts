export function money(value: number, currency = "BRL"): string {
  try { return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(value); }
  catch { return `${currency} ${value.toFixed(2)}`; }
}
export function dateLabel(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(date);
}
export function safeUrl(raw?: string | null): string | null {
  if (!raw) return null;
  try { const url = new URL(raw, window.location.href); return ["https:", "http:"].includes(url.protocol) ? url.href : null; }
  catch { return null; }
}
