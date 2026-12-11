"use client";

import { useEffect } from "react";
import { useTheme } from "next-themes";

/** Keeps next-themes on the colour named by `?color=` during a local preview. */
export function ColorSync() {
  const { setTheme } = useTheme();

  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    const color = new URLSearchParams(window.location.search).get("color");
    if (color === "light" || color === "dark") setTheme(color);
  }, [setTheme]);

  return null;
}
