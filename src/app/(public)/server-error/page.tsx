import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Server error", robots: { index: false, follow: false } };

export default function ServerErrorPage() {
  return (
    <article className="wrap section prose">
      <p className="kicker">500</p>
      <h1>The desk hit an error.</h1>
      <p>
        This page is the stable stop for a failed render. If a live page throws, the error screen offers a retry and a way home. Nothing here is a quote.
      </p>
      <Link className="btn btn-primary" href="/">Home</Link>
    </article>
  );
}
