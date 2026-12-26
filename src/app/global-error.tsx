"use client";

// Replaces the root layout when rendering it fails, so it carries its own page.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="sr-Latn">
      <body style={{ fontFamily: "system-ui", padding: "2rem", textAlign: "center" }}>
        <h1 style={{ fontSize: "1.25rem" }}>Došlo je do greške · Something went wrong</h1>
        <button onClick={reset} style={{ marginTop: "1rem", padding: "0.5rem 1rem" }}>
          Pokušajte ponovo · Try again
        </button>
      </body>
    </html>
  );
}
