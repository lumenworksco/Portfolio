import Moved from "../_routes/Moved";

// The orb and its seven chapters now open from the agent core on the home page.
// This route stays so old links keep working: /#chapters opens them straight away.
export default function OrbMoved() {
  return (
    <Moved from="/orb/" to="/#chapters" title="The orb has moved" linkLabel="Open the chapters">
      The orb and its seven chapters now open from the agent core on the home page. Taking you there now.
    </Moved>
  );
}
