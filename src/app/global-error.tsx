"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "Georgia, serif", background: "#f3efe6", color: "#1d1915", margin: 0 }}>
        <main id="main" style={{ maxWidth: 640, margin: "10vh auto", padding: 24 }}>
          <p style={{ letterSpacing: "0.14em", textTransform: "uppercase", color: "#1a6560" }}>Memory Agent</p>
          <h1 style={{ fontSize: 40 }}>The workspace hit a serious error.</h1>
          <p>Refresh the page. If it keeps failing, the database or session secret may be missing.</p>
          {error.digest ? <p>Reference {error.digest}</p> : null}
          <button type="button" onClick={reset} style={{ padding: "10px 16px", borderRadius: 999, background: "#1a6560", color: "#f5fffd", border: 0 }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
