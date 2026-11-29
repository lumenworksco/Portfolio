import Moved from "../_routes/Moved";

// Research lives on its own site, together with the Mabushi Lab engineering work.
// This route stays so existing links and bookmarks keep working.
export default function ResearchMoved() {
  return (
    <Moved from="/research/" to="https://research.braunf.com/" title="Research has moved" linkLabel="Go to research">
      The research and the Mabushi Lab engineering work now share one site. Taking you there now.
    </Moved>
  );
}
