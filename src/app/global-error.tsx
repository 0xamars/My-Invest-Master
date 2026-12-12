"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          background: "#16110C",
          color: "#f4efe8",
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
        }}
      >
        <main
          role="alert"
          style={{
            maxWidth: "32rem",
            margin: "4rem auto",
            padding: "1.5rem",
          }}
        >
          <h1 style={{ fontSize: "1.125rem", fontWeight: 600, margin: 0 }}>
            This page could not be loaded
          </h1>
          <p style={{ marginTop: "0.5rem", lineHeight: 1.6, color: "#c9bfb4" }}>
            Something went wrong. Try again. Educational, not advice.
          </p>
          {error.digest ? (
            <p style={{ marginTop: "0.75rem", fontSize: "0.75rem", color: "#a3988c" }}>
              Reference {error.digest}
            </p>
          ) : null}
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: "1.25rem",
              height: "2.5rem",
              padding: "0 1rem",
              border: 0,
              borderRadius: "0.5rem",
              background: "#ff7a62",
              color: "#1c120c",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
