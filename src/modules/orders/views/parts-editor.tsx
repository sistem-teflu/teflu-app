'use client';

import * as React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FieldError } from '@/components/forms/action-form';
import type { OrderPart } from '../model/types';

interface Row {
  key: number;
  qty: string;
  description: string;
}

/**
 * Editor de la tabla "Refacciones utilizadas": filas dinámicas con cantidad y descripción.
 * Envía los datos como campos repetidos `partQty` / `partDescription` (los lee collectParts en el controlador).
 */
export function PartsEditor({ initial }: { initial: OrderPart[] }) {
  const nextKey = React.useRef(0);
  const makeRow = (qty = '', description = ''): Row => ({ key: nextKey.current++, qty, description });

  const [rows, setRows] = React.useState<Row[]>(() =>
    initial.length > 0 ? initial.map((p) => makeRow(String(p.qty), p.description)) : [makeRow()],
  );

  /** Actualiza un campo de una fila. */
  const update = (key: number, patch: Partial<Row>) =>
    setRows((current) => current.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">Refacciones utilizadas</span>
        <Button type="button" variant="outline" size="sm" onClick={() => setRows((c) => [...c, makeRow()])}>
          <Plus className="h-4 w-4" aria-hidden /> Agregar
        </Button>
      </div>

      <ul className="space-y-2">
        {rows.map((row, index) => (
          <li key={row.key} className="grid grid-cols-[84px_1fr_auto] items-center gap-2">
            <Input
              name="partQty"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              placeholder="Cant."
              aria-label={`Cantidad de la refacción ${index + 1}`}
              value={row.qty}
              onChange={(e) => update(row.key, { qty: e.target.value })}
            />
            <Input
              name="partDescription"
              placeholder="Descripción (ej. Lainas)"
              aria-label={`Descripción de la refacción ${index + 1}`}
              maxLength={200}
              value={row.description}
              onChange={(e) => update(row.key, { description: e.target.value })}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Quitar refacción ${index + 1}`}
              onClick={() => setRows((c) => (c.length > 1 ? c.filter((r) => r.key !== row.key) : [makeRow()]))}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </li>
        ))}
      </ul>
      <FieldError name="parts" />
    </div>
  );
}
