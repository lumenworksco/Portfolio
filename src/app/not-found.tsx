import type { Metadata } from "next";
import Lost from "./_routes/Lost";
import LostLoader from "./_routes/LostLoader";

// Exported as out/404.html, which GitHub Pages serves for any unknown path. The static
// 404 (also what visitors without JavaScript get) is swapped for the live one, where the
// agents search the site map for the address and point at the closest page.
export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <LostLoader>
      <Lost />
    </LostLoader>
  );
}
