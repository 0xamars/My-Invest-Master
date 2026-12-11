import { ColorSync } from "@/components/brand/color-sync";
import { brandThemeCss } from "@/lib/brand/themes";

/**
 * Applies a brand direction before paint, in development only.
 * `?brand=a|b|c` is stored for the rest of the session so the header
 * stays on that direction when you open another page.
 * `?brand=off` clears it. `?color=light|dark` sets the colour mode.
 * Production renders nothing.
 */
export function BrandPreviewScript() {
  if (process.env.NODE_ENV !== "development") return null;
  const env = process.env.NEXT_PUBLIC_BRAND_THEME ?? "";
  const source = `(() => {
    var allowed = ["a", "b", "c"];
    var env = ${JSON.stringify(env)};
    var params = new URLSearchParams(location.search);
    var brand = params.get("brand");
    var key = "investsalsa-brand";
    if (brand === "off" || brand === "current") {
      try { sessionStorage.removeItem(key); } catch (e) {}
      brand = "";
    } else if (allowed.indexOf(brand) === -1) {
      var stored = "";
      try { stored = sessionStorage.getItem(key) || ""; } catch (e) {}
      brand = allowed.indexOf(stored) !== -1 ? stored : (allowed.indexOf(env) !== -1 ? env : "");
    } else {
      try { sessionStorage.setItem(key, brand); } catch (e) {}
    }
    if (brand) document.documentElement.setAttribute("data-brand", brand);
    else document.documentElement.removeAttribute("data-brand");
    var color = params.get("color");
    if (color === "light" || color === "dark") {
      document.documentElement.classList.remove("light", "dark");
      document.documentElement.classList.add(color);
      try { localStorage.setItem("theme", color); } catch (e) {}
    }
  })();`;

  return (
    <>
      <style id="brand-themes">{brandThemeCss()}</style>
      <script dangerouslySetInnerHTML={{ __html: source }} />
    </>
  );
}

export function BrandColorSync() {
  if (process.env.NODE_ENV !== "development") return null;
  return <ColorSync />;
}
