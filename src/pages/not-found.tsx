import { Link } from "react-router";

export const NotFound = () => (
  <div className="flex flex-col items-start gap-4 py-16">
    <h1>Page not found</h1>
    <p className="text-muted-foreground">There's nothing at this address.</p>
    <Link to="/">Go home</Link>
  </div>
);
