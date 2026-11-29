import { RouteStyles } from "./styles";
import ReplaceOnMount from "./ReplaceOnMount";

type Props = {
  /** The old path, shown in the marker, e.g. "/orb/". */
  from: string;
  /** Where the page now lives: a path on this site or a full URL. */
  to: string;
  title: string;
  children: React.ReactNode;
  linkLabel: string;
};

// A page that has moved. Static export means no server redirects, so it leaves three ways:
// - an inline script that runs while the HTML is still being parsed (before React loads),
// - a meta refresh, for browsers with JavaScript off (React puts it in <head>),
// - ReplaceOnMount, for the rare client-side navigation, where the inline script does not run.
// The link stays visible in case all three are blocked.
export default function Moved({ from, to, title, children, linkLabel }: Props) {
  const shown = to.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return (
    <main className="rt-shell">
      <RouteStyles />
      <script dangerouslySetInnerHTML={{ __html: `location.replace(${JSON.stringify(to)})` }} />
      <meta httpEquiv="refresh" content={`0; url=${to}`} />
      <ReplaceOnMount to={to} />
      <div className="rt-grid" aria-hidden="true" />
      <div className="rt-grain" aria-hidden="true" />
      <div className="rt-card">
        <p className="rt-marker">
          {"// moved · "}
          {from} <span>→</span> {shown}
        </p>
        <h1 className="rt-title">{title}</h1>
        <p className="rt-text">{children}</p>
        <div className="rt-progress" aria-hidden="true" />
        <div className="rt-links">
          <a href={to} className="rt-btn rt-primary">
            {linkLabel} <span className="rt-to">{shown}</span>
          </a>
        </div>
      </div>
    </main>
  );
}
