"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
        <main style={{ textAlign: "center", padding: 24 }}>
          <h1 style={{ fontSize: 18 }}>Something went wrong</h1>
          <p style={{ color: "#666" }}>The page failed to load. Try again, and if it keeps happening let an admin know.</p>
          <button type="button" onClick={reset} style={{ marginTop: 12, padding: "8px 14px" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
