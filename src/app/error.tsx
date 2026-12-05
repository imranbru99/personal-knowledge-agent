"use client";

import Link from "next/link";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main id="main" className="mx-auto grid max-w-xl flex-1 content-center gap-4 px-4 py-20">
      <p className="eyebrow">Error</p>
      <h1 className="text-5xl">This page could not finish.</h1>
      <p className="text-muted">The request failed before a complete screen could be shown. You can try again.</p>
      {error.digest ? <p className="text-sm text-muted">Reference {error.digest}</p> : null}
      <div className="flex gap-2">
        <button className="btn btn-primary" type="button" onClick={reset}>
          Try again
        </button>
        <Link className="btn btn-ghost" href="/">
          Home
        </Link>
      </div>
    </main>
  );
}
