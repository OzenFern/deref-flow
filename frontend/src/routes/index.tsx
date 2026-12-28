import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <main>
      <h1>DerefFlow</h1>
      <Link to="/auth/login">Log in</Link>
      <br />
      <Link to="/dashboard">Dashboard</Link>
    </main>
  );
}
