"use client";

import { useEffect } from "react";

// Fallback for a client-side navigation to a moved page, where the inline script never runs.
export default function ReplaceOnMount({ to }: { to: string }) {
  useEffect(() => {
    window.location.replace(to);
  }, [to]);
  return null;
}
