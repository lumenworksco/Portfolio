"use client";

import { lazy, Suspense, useSyncExternalStore } from "react";

// Swaps the static 404 for the live one once in the browser. The live one is a separate
// chunk, loaded only when a 404 is actually shown (the root not-found sits in every page's
// tree, so anything imported here directly would load everywhere).
const LostLive = lazy(() => import("./LostLive"));

const noop = () => () => {};

export default function LostLoader({ children }: { children: React.ReactNode }) {
  const browser = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  if (!browser) return children;
  return (
    <Suspense fallback={children}>
      <LostLive />
    </Suspense>
  );
}
