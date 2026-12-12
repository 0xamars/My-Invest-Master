"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          background: "#16110C",
          color: "#F4EFE6",
          fontFamily: "system-ui, sans-serif",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "2rem",
        }}
      >
        <div style={{ maxWidth: "28rem" }}>
          <h1 style={{ fontSize: "1.25rem", margin: "0 0 0.75rem" }}>
            Something went wrong
          </h1>
          <p style={{ margin: "0 0 1rem", lineHeight: 1.5 }}>
            InvestSalsa hit an error loading this page. Educational, not advice.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              background: "#3D8F6E",
              color: "#16110C",
              border: 0,
              borderRadius: "8px",
              padding: "0.6rem 1rem",
              font: "inherit",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
