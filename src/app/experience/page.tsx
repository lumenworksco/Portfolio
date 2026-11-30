import Moved from "../_routes/Moved";

// The experience page was folded into the home page's path. This route stays so old links keep working.
export default function ExperienceMoved() {
  return (
    <Moved from="/experience/" to="/#path" title="Experience has moved" linkLabel="Open the path">
      My experience is now the path on the home page, from Luxembourg to Leuven to Tsukuba. Taking you there now.
    </Moved>
  );
}
