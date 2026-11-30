import Moved from "../_routes/Moved";

// The orb now opens from the home page. This route stays so old links keep working.
export default function AgentMoved() {
  return (
    <Moved from="/agent/" to="/#chapters" title="The orb has moved" linkLabel="Open the chapters">
      The orb and its seven chapters now open from the agent core on the home page. Taking you there now.
    </Moved>
  );
}
