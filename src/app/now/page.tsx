import Moved from "../_routes/Moved";

// "Now" is a tab of the Pokédex. This route stays so old links keep working.
export default function NowMoved() {
  return (
    <Moved from="/now/" to="/pokedex/#now" title="Now has moved" linkLabel="Open the Pokédex">
      What I am up to now lives inside the Pokédex. Taking you there now.
    </Moved>
  );
}
