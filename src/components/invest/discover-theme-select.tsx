"use client";

import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { discoverThemePath, INVEST_DISCOVER_PATH } from "@/lib/chrome/nav";
import type { DiscoverThemeGroup } from "@/lib/invest/discover-themes";

export function DiscoverThemeSelect({
  themeId,
  menu,
}: {
  themeId: string | null;
  menu: DiscoverThemeGroup[];
}) {
  const router = useRouter();

  return (
    <div className="relative mt-4 max-w-xl">
      <label htmlFor="discover-theme" className="sr-only">
        Theme
      </label>
      <select
        id="discover-theme"
        value={themeId ?? ""}
        className="h-11 w-full appearance-none rounded-[var(--radius)] border border-border bg-muted py-2 pr-10 pl-3 text-base text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 md:text-sm"
        onChange={(event) => {
          const next = event.target.value;
          router.push(next ? discoverThemePath(next) : INVEST_DISCOVER_PATH, {
            scroll: false,
          });
        }}
      >
        <option value="">Choose a theme</option>
        {menu.map((group) =>
          group.themeId ? (
            <option key={group.themeId} value={group.themeId}>
              {group.label}
            </option>
          ) : (
            <optgroup key={group.id} label={group.label}>
              {group.options.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </optgroup>
          ),
        )}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  );
}
