import Moved from "../_routes/Moved";

// The resume page was folded into the home page's path. This route stays so old links keep working.
export default function PortfolioMoved() {
  return (
    <Moved from="/portfolio/" to="/#path" title="The resume has moved" linkLabel="Open the path">
      My path, from Luxembourg to Leuven to Tsukuba, is now on the home page. Taking you there now.
    </Moved>
  );
}
