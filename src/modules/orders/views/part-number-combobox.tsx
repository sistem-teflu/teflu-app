'use client';

import * as React from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import { Input } from '@/components/ui/input';

export interface PartNumberOption {
  partNumber: string;
  customer: string | null;
}

interface PartNumberComboboxProps {
  name: string;
  options: PartNumberOption[];
  defaultValue?: string;
}

export function PartNumberCombobox({ name, options, defaultValue = '' }: PartNumberComboboxProps) {
  const [selected, setSelected] = React.useState(defaultValue);
  const [query, setQuery] = React.useState(defaultValue);
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
        setQuery(selected);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [selected]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.partNumber.toLowerCase().includes(q) ||
        (o.customer ?? '').toLowerCase().includes(q),
    );
  }, [options, query]);

  const pick = (value: string) => {
    setSelected(value);
    setQuery(value);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <input type="hidden" name={name} value={selected} />
      <div className="relative">
        <Input
          id={name}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder="Escribe para filtrar número de parte…"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelected(e.target.value);
            setOpen(true);
          }}
          className="pr-14"
        />
        <div className="absolute inset-y-0 right-1 flex items-center gap-0.5">
          {query && (
            <button
              type="button"
              onClick={() => {
                setSelected('');
                setQuery('');
              }}
              aria-label="Limpiar número de parte"
              className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Mostrar opciones"
            className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>
      </div>

      {open && (
        <ul
          role="listbox"
          className="absolute z-50 mt-1 max-h-56 w-full overflow-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
        >
          {filtered.length === 0 ? (
            <li className="px-2 py-2 text-sm text-muted-foreground">Sin coincidencias.</li>
          ) : (
            filtered.map((opt) => {
              const isSelected = selected === opt.partNumber;
              return (
                <li
                  key={opt.partNumber}
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pick(opt.partNumber);
                  }}
                  className="flex cursor-pointer items-center justify-between rounded-sm px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground"
                >
                  <div>
                    <span className="font-medium">{opt.partNumber}</span>
                    {opt.customer && (
                      <span className="ml-2 text-xs text-muted-foreground">{opt.customer}</span>
                    )}
                  </div>
                  {isSelected && <Check className="h-4 w-4 text-primary" />}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}