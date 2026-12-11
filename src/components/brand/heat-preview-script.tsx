/**
 * Development-only override. Runs before the body paints.
 * Production renders nothing, so the server attribute is the only switch.
 */
export function HeatPreviewScript() {
  if (process.env.NODE_ENV !== "development") return null;
  const source = `(function () {
    var brand = new URLSearchParams(location.search).get("brand");
    if (brand === "heat" || brand === "b") {
      document.documentElement.setAttribute("data-brand", "heat");
    } else if (brand === "off" || brand === "current") {
      document.documentElement.removeAttribute("data-brand");
    }
  })();`;
  return <script dangerouslySetInnerHTML={{ __html: source }} />;
}
