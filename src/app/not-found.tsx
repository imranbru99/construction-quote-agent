import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="wrap section prose">
      <p className="kicker">404</p>
      <h1>That page is not on the board.</h1>
      <p>The address does not match a public page, a project, or a quote.</p>
      <div className="cluster">
        <Link className="btn btn-primary" href="/">Home</Link>
        <Link className="btn" href="/contact">Contact</Link>
      </div>
    </main>
  );
}
