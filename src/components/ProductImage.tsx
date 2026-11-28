import { useState } from "react";
import { safeUrl } from "../lib/format";
export function ProductImage({ src, alt, className = "" }: { src?: string | null; alt: string; className?: string }) {
  const [broken, setBroken] = useState(false);
  return <img className={className} src={broken ? "/assets/logos/icon-symbol.svg" : safeUrl(src) || "/assets/logos/icon-symbol.svg"} alt={alt} loading="lazy" onError={() => setBroken(true)} />;
}
