import { createContext, useContext, useState, type ReactNode } from "react";
const Context = createContext<((message: string) => void) | null>(null);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  return <Context.Provider value={setMessage}>
    {children}
    {message && <div className="toast" role="status" aria-live="polite">{message}<button type="button" onClick={() => setMessage(null)} aria-label="Dismiss notification">×</button></div>}
  </Context.Provider>;
}
export function useToast() { const show = useContext(Context); if (!show) throw new Error("ToastProvider missing"); return show; }
