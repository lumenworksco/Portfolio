import Moved from "../_routes/Moved";

// The uses page was replaced by Now, which is now a tab of the Pokédex. This route stays so old links keep working.
export default function UsesMoved() {
  return (
    <Moved from="/uses/" to="/pokedex/#now" title="Uses has moved" linkLabel="Open the Pokédex">
      The uses page became Now, which lives inside the Pokédex. Taking you there now.
    </Moved>
  );
}
