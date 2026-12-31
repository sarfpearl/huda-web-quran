/**
 * Re-mounts on every navigation inside the website, so the page content
 * fades in softly (opacity + a few px, 180 ms, see .page-enter in globals.css;
 * off under prefers-reduced-motion). The nav and footer live in the layout and
 * stay put.
 */
export default function SiteTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
