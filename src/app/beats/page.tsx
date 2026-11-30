import Moved from "../_routes/Moved";

// Beats was renamed from /beats/ to /music/. This route stays so old links keep working.
export default function BeatsMoved() {
  return (
    <Moved from="/beats/" to="/music/" title="Beats has moved" linkLabel="Open Beats">
      Beats now lives at /music/. Taking you there now.
    </Moved>
  );
}
