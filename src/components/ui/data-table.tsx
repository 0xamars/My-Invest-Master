"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

export type DataColumn<T> = {
  id: string;
  header: string;
  align?: "left" | "right";
  sortValue?: (row: T) => string | number;
  cell: (row: T) => ReactNode;
};

export function DataTable<T>({
  columns,
  rows,
  getKey,
  initialSort,
  caption,
  className,
}: {
  columns: DataColumn<T>[];
  rows: T[];
  getKey: (row: T) => string;
  initialSort?: { id: string; direction: "asc" | "desc" };
  caption?: string;
  className?: string;
}) {
  const [sort, setSort] = useState(initialSort ?? null);

  const ordered = useMemo(() => {
    if (!sort) return rows;
    const column = columns.find((item) => item.id === sort.id);
    if (!column?.sortValue) return rows;
    const copy = [...rows];
    copy.sort((a, b) => {
      const left = column.sortValue!(a);
      const right = column.sortValue!(b);
      const compared =
        typeof left === "number" && typeof right === "number"
          ? left - right
          : String(left).localeCompare(String(right));
      return sort.direction === "asc" ? compared : -compared;
    });
    return copy;
  }, [columns, rows, sort]);

  function toggle(id: string) {
    setSort((current) => {
      if (!current || current.id !== id) return { id, direction: "desc" };
      return { id, direction: current.direction === "desc" ? "asc" : "desc" };
    });
  }

  return (
    <div data-slot="table-container" className={cn("w-full", className)}>
      <table data-slot="table" className="w-full caption-bottom text-sm">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead data-slot="table-header">
          <tr>
            {columns.map((column) => {
              const sortable = Boolean(column.sortValue);
              const active = sort?.id === column.id;
              return (
                <th
                  key={column.id}
                  scope="col"
                  aria-sort={
                    active ? (sort?.direction === "asc" ? "ascending" : "descending") : "none"
                  }
                  className={cn(
                    "type-caption h-10 px-3 text-left font-semibold uppercase tracking-wide text-muted-foreground",
                    column.align === "right" && "num text-right",
                  )}
                >
                  {sortable ? (
                    <button
                      type="button"
                      className={cn(
                        "inline-flex items-center gap-1 rounded-sm hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                        column.align === "right" && "ml-auto",
                      )}
                      onClick={() => toggle(column.id)}
                    >
                      {column.header}
                      {active ? (
                        sort?.direction === "asc" ? (
                          <ArrowUp className="size-3" aria-hidden />
                        ) : (
                          <ArrowDown className="size-3" aria-hidden />
                        )
                      ) : null}
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {ordered.map((row) => (
            <tr key={getKey(row)} data-slot="table-row" className="border-t border-border">
              {columns.map((column) => (
                <td
                  key={column.id}
                  className={cn(
                    "px-3 py-3 align-middle",
                    column.align === "right" && "num text-right",
                  )}
                >
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
