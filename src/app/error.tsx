"use client";

import Link from "next/link";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="wrap section prose">
      <p className="kicker">Error</p>
      <h1>Something broke while loading this view.</h1>
      <p>The quoting desk is still running. Try the view again, or return home.</p>
      {error.digest ? <p className="fine">Reference {error.digest}</p> : null}
      <div className="cluster">
        <button className="btn btn-primary" type="button" onClick={() => reset()}>Try again</button>
        <Link className="btn" href="/server-error">Server error page</Link>
        <Link className="btn" href="/">Home</Link>
      </div>
    </main>
  );
}
