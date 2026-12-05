import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Forbidden", robots: { index: false, follow: false } };

export default function ForbiddenPage() {
  return (
    <article className="wrap section prose">
      <p className="kicker">403</p>
      <h1>That action is outside this role.</h1>
      <p>Staff can run the desk, but they cannot edit roles or delete users. Contractors stay in their own clients and projects.</p>
      <div className="cluster">
        <Link className="btn btn-primary" href="/">Home</Link>
        <Link className="btn" href="/contact">Contact</Link>
      </div>
    </article>
  );
}
