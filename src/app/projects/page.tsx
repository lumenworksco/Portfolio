import Moved from "../_routes/Moved";

// Projects live on their own site. This route stays so old links keep working.
export default function ProjectsMoved() {
  return (
    <Moved from="/projects/" to="https://projects.braunf.com/" title="Projects have moved" linkLabel="Go to projects">
      Apps, tools and AI systems now have their own site. Taking you there now.
    </Moved>
  );
}
