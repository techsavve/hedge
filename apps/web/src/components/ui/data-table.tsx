"use client";

import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown, Download, Search } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { downloadCsv } from "@/lib/csv";
import { Button } from "./button";
import { Input } from "./field";

export interface RowContext<T> {
  /** Index within the current page. */
  index: number;
  /** The rows on the current page, in display order (for "first of group" logic). */
  page: T[];
}

export interface Column<T> {
  id: string;
  header: ReactNode;
  cell: (row: T, ctx: RowContext<T>) => ReactNode;
  /** Makes the column sortable. */
  sort?: (row: T) => number | string | null;
  /** Value written to CSV; columns without it are left out of the export. */
  csv?: (row: T) => string | number | null;
  /** CSV header when `header` isn't plain text. */
  csvHeader?: string;
  align?: "left" | "right" | "center";
  className?: string;
  headerClassName?: string;
  /** Exported to CSV but not shown in the table. */
  csvOnly?: boolean;
}

type Sort = { id: string; dir: "asc" | "desc" } | null;

/**
 * Table with optional search, sortable headers, pagination and CSV export, all client-side.
 * Sized for desk-scale data (hundreds to a few thousand rows).
 */
export function DataTable<T>({
  rows,
  columns,
  rowKey,
  initialSort = null,
  search,
  searchPlaceholder = "Search",
  pageSize = 25,
  exportName,
  toolbar,
  empty,
  rowClassName,
  dense,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  initialSort?: Sort;
  /** Text to match the search box against; omit to hide the search box. */
  search?: (row: T) => string;
  searchPlaceholder?: string;
  pageSize?: number;
  /** File name for "Export CSV"; omit to hide the button. */
  exportName?: string;
  /** Extra controls next to the search box (filters…). */
  toolbar?: ReactNode;
  empty?: ReactNode;
  rowClassName?: (row: T, ctx: RowContext<T>) => string | undefined;
  dense?: boolean;
}) {
  const [sort, setSort] = useState<Sort>(initialSort);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q && search ? rows.filter((r) => search(r).toLowerCase().includes(q)) : rows;
  }, [rows, query, search]);

  const sorted = useMemo(() => {
    const col = sort && columns.find((c) => c.id === sort.id);
    if (!col?.sort) return filtered;
    const key = col.sort;
    const dir = sort!.dir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const x = key(a);
      const y = key(b);
      if (x === y) return 0;
      if (x === null) return 1;
      if (y === null) return -1;
      return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))) * dir;
    });
  }, [filtered, sort, columns]);

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const current = Math.min(page, pages - 1);
  const pageRows = sorted.slice(current * pageSize, current * pageSize + pageSize);

  const toggleSort = (id: string) => {
    setPage(0);
    setSort((s) => (s?.id !== id ? { id, dir: "asc" } : s.dir === "asc" ? { id, dir: "desc" } : null));
  };

  const exportCsv = () => {
    const cols = columns.filter((c) => c.csv);
    downloadCsv(
      `${exportName}-${new Date().toISOString().slice(0, 10)}`,
      cols.map((c) => c.csvHeader ?? (typeof c.header === "string" ? c.header : c.id)),
      sorted.map((r) => cols.map((c) => c.csv!(r))),
    );
  };

  const visible = columns.filter((c) => !c.csvOnly);
  const hasToolbar = Boolean(search || toolbar || exportName);
  const alignCls = (a?: Column<T>["align"]) => (a === "right" ? "text-right" : a === "center" ? "text-center" : "text-left");

  return (
    <div className="min-w-0">
      {hasToolbar && (
        <div className="flex flex-wrap items-center gap-2 px-5 pb-4">
          {search && (
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input value={query} onChange={(e) => (setQuery(e.target.value), setPage(0))} placeholder={searchPlaceholder} aria-label={searchPlaceholder} className="pl-8" />
            </div>
          )}
          {toolbar}
          {exportName && (
            <Button variant="secondary" onClick={exportCsv} disabled={!sorted.length} className="ml-auto">
              <Download aria-hidden /> Export CSV
            </Button>
          )}
        </div>
      )}

      <div className="relative overflow-x-auto border-t">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              {visible.map((c) => {
                const active = sort?.id === c.id;
                return (
                  <th
                    key={c.id}
                    scope="col"
                    aria-sort={active ? (sort!.dir === "asc" ? "ascending" : "descending") : c.sort ? "none" : undefined}
                    className={cn(
                      "h-10 border-b bg-muted/60 px-4 text-xs font-medium whitespace-nowrap text-muted-foreground first:pl-5 last:pr-5",
                      alignCls(c.align),
                      c.headerClassName,
                    )}
                  >
                    {c.sort ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(c.id)}
                        className={cn("inline-flex items-center gap-1 rounded hover:text-foreground", active && "text-foreground", c.align === "right" && "flex-row-reverse")}
                      >
                        {c.header}
                        {active ? sort!.dir === "asc" ? <ArrowUp className="size-3.5" /> : <ArrowDown className="size-3.5" /> : <ChevronsUpDown className="size-3.5 opacity-50" />}
                      </button>
                    ) : (
                      c.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="tabular">
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={visible.length} className="px-5 py-12 text-center text-sm text-muted-foreground">
                  {query ? `No results for “${query}”.` : (empty ?? "Nothing to show.")}
                </td>
              </tr>
            ) : (
              pageRows.map((row, index) => {
                const ctx = { index, page: pageRows };
                return (
                  <tr key={rowKey(row)} className={cn("transition-colors hover:bg-muted/50 [&:last-child>td]:border-b-0", rowClassName?.(row, ctx))}>
                    {visible.map((c) => (
                      <td key={c.id} className={cn("border-b px-4 align-middle text-foreground first:pl-5 last:pr-5", dense ? "py-2" : "py-3", alignCls(c.align), c.className)}>
                        {c.cell(row, ctx)}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {sorted.length > pageSize && (
        <div className="flex items-center justify-between gap-3 border-t px-5 py-3 text-sm text-muted-foreground">
          <span className="tabular">
            {current * pageSize + 1}–{Math.min(sorted.length, (current + 1) * pageSize)} of {sorted.length.toLocaleString()}
          </span>
          <div className="flex items-center gap-1">
            <Button variant="secondary" size="icon" onClick={() => setPage(current - 1)} disabled={current === 0} aria-label="Previous page">
              <ChevronLeft />
            </Button>
            <span className="tabular px-2 text-xs">
              Page {current + 1} of {pages}
            </span>
            <Button variant="secondary" size="icon" onClick={() => setPage(current + 1)} disabled={current >= pages - 1} aria-label="Next page">
              <ChevronRight />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
