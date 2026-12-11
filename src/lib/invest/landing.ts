/** Server branch for /invest. The hub is chosen before the first client paint. */
export function investLandingKind(overview: boolean): "hub" | "book" {
  return overview ? "hub" : "book";
}
