import { useEffect, useState } from "react";

/**
 * Keeps a popover mounted for `ms` after it closes, so it can play its closing
 * animation (.huda-corner-out). `shown`: render it; `closing`: it is on its way out.
 */
export function useLingering(open: boolean, ms = 260) {
  const [lingering, setLingering] = useState(false);
  useEffect(() => {
    if (open) {
      setLingering(true);
      return;
    }
    const t = setTimeout(() => setLingering(false), ms);
    return () => clearTimeout(t);
  }, [open, ms]);
  return { shown: open || lingering, closing: !open && lingering };
}
