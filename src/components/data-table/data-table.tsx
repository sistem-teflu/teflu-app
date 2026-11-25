'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type RowData,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';

// Datos extra que puede llevar cada columna (columnDef.meta):
//   label     → nombre que se muestra en el menú "Columnas"
//   className → clases para el encabezado y las celdas (ej. "hidden md:table-cell" para ocultar en móvil)
declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    label?: string;
    className?: string;
  }
}

/** Paginación hecha por el servidor (la página lee ?page= y consulta solo esa porción). */
export interface ServerPagination {
  page: number;
  pageCount: number;
  total: number;
  /** Filtros de la URL que deben conservarse al cambiar de página (ej. { q, status }). */
  params: Record<string, string | undefined>;
}

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  /** Si se define, muestra un buscador que filtra las filas cargadas (modo cliente). */
  searchPlaceholder?: string;
  /** Filas por página en modo cliente. */
  pageSize?: number;
  emptyMessage?: string;
  /** Si se define, la tabla NO pagina ni ordena por su cuenta: usa la paginación del servidor. */
  serverPagination?: ServerPagination;
  /** Columnas ocultas al inicio, ej. { description: false }. */
  initialColumnVisibility?: VisibilityState;
}

/** Arma la URL de una página conservando los filtros. */
function pageHref(pathname: string, params: Record<string, string | undefined>, page: number): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) search.set(key, value);
  if (page > 1) search.set('page', String(page));
  const qs = search.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

/**
 * Tabla de datos estándar de la app (patrón DataTable de shadcn + TanStack Table).
 * Modo cliente (por defecto): buscador, orden por columna, paginación y menú de columnas.
 * Modo servidor (serverPagination): para listas grandes; solo muestra la página recibida.
 *
 * Las columnas se definen en un archivo "use client" aparte (ver modules/*\/views/*-columns.tsx).
 */
export function DataTable<TData, TValue>({
  columns,
  data,
  searchPlaceholder,
  pageSize = 10,
  emptyMessage = 'Sin resultados.',
  serverPagination,
  initialColumnVisibility = {},
}: DataTableProps<TData, TValue>) {
  const pathname = usePathname();
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = React.useState('');
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>(initialColumnVisibility);

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter, columnVisibility },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onColumnVisibilityChange: setColumnVisibility,
    enableSorting: !serverPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    ...(serverPagination ? {} : { getPaginationRowModel: getPaginationRowModel() }),
    initialState: { pagination: { pageSize } },
  });

  const hideableColumns = table.getAllColumns().filter((column) => column.getCanHide());
  const rows = table.getRowModel().rows;

  return (
    <div className="space-y-3">
      {/* Barra superior: buscador + menú de columnas */}
      <div className="flex items-center gap-2">
        {searchPlaceholder && !serverPagination && (
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" aria-hidden />
            <Input
              value={globalFilter}
              onChange={(event) => setGlobalFilter(event.target.value)}
              placeholder={searchPlaceholder}
              aria-label="Buscar en la tabla"
              className="pl-8"
            />
          </div>
        )}
        {hideableColumns.length > 1 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="ml-auto">
                Columnas <ChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {hideableColumns.map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.id}
                  checked={column.getIsVisible()}
                  onCheckedChange={(value) => column.toggleVisibility(Boolean(value))}
                >
                  {column.columnDef.meta?.label ?? column.id}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* Tabla */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                    <TableHead key={header.id} className={header.column.columnDef.meta?.className}>
                      {header.isPlaceholder ? null : header.column.getCanSort() ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="-ml-3 h-8"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {sorted === 'asc' ? (
                            <ArrowUp />
                          ) : sorted === 'desc' ? (
                            <ArrowDown />
                          ) : (
                            <ArrowUpDown className="opacity-50" />
                          )}
                        </Button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length ? (
              rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className={cell.column.columnDef.meta?.className}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={table.getVisibleLeafColumns().length} className="h-24 text-center text-muted-foreground">
                  {emptyMessage}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Paginación */}
      <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>
          {serverPagination ? serverPagination.total : table.getFilteredRowModel().rows.length}{' '}
          {(serverPagination ? serverPagination.total : table.getFilteredRowModel().rows.length) === 1 ? 'registro' : 'registros'}
        </span>

        {serverPagination ? (
          serverPagination.pageCount > 1 && (
            <nav className="flex items-center gap-2" aria-label="Paginación">
              <Button
                asChild
                variant="outline"
                size="sm"
                className={cn(serverPagination.page <= 1 && 'pointer-events-none opacity-50')}
              >
                <Link
                  href={pageHref(pathname, serverPagination.params, serverPagination.page - 1)}
                  aria-disabled={serverPagination.page <= 1}
                >
                  Anterior
                </Link>
              </Button>
              <span>
                Página {serverPagination.page} de {serverPagination.pageCount}
              </span>
              <Button
                asChild
                variant="outline"
                size="sm"
                className={cn(serverPagination.page >= serverPagination.pageCount && 'pointer-events-none opacity-50')}
              >
                <Link
                  href={pageHref(pathname, serverPagination.params, serverPagination.page + 1)}
                  aria-disabled={serverPagination.page >= serverPagination.pageCount}
                >
                  Siguiente
                </Link>
              </Button>
            </nav>
          )
        ) : (
          table.getPageCount() > 1 && (
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
                Anterior
              </Button>
              <span>
                Página {table.getState().pagination.pageIndex + 1} de {table.getPageCount()}
              </span>
              <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
                Siguiente
              </Button>
            </div>
          )
        )}
      </div>
    </div>
  );
}
