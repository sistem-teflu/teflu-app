'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Check, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { assignPartNumbersAction, createToolingAction } from '../controller/actions';
import type { ToolingRow } from '../model/repository';

interface ToolingsManagerProps {
  initialToolings: ToolingRow[];
  allPartNumbers: Array<{ partNumber: string; customer: string | null }>;
}

export function ToolingsManager({ initialToolings, allPartNumbers }: ToolingsManagerProps) {
  const router = useRouter();
  const [selectedId, setSelectedId] = React.useState<number | null>(initialToolings[0]?.id ?? null);
  const [selectedParts, setSelectedParts] = React.useState<Set<string>>(
    () => new Set(initialToolings[0]?.partNumbers ?? []),
  );
  const [search, setSearch] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  const [createMsg, setCreateMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [assignMsg, setAssignMsg] = React.useState<string | null>(null);

  const activeTooling = initialToolings.find((t) => t.id === selectedId) ?? null;

  const handleSelectTooling = (tooling: ToolingRow) => {
    setSelectedId(tooling.id);
    setSelectedParts(new Set(tooling.partNumbers));
    setAssignMsg(null);
  };

  const togglePart = (pn: string) => {
    setSelectedParts((prev) => {
      const next = new Set(prev);
      if (next.has(pn)) next.delete(pn);
      else next.add(pn);
      return next;
    });
  };

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreateMsg(null);
    const form = e.currentTarget;
    const formData = new FormData(form);
    const res = await createToolingAction({ ok: false }, formData);
    if (res?.ok) {
      setCreateMsg({ ok: true, text: res.message ?? 'Herramental creado.' });
      form.reset();
      router.refresh();
    } else {
      setCreateMsg({ ok: false, text: res?.message ?? 'No se pudo crear el herramental.' });
    }
  };

  const handleSaveParts = async () => {
    if (!activeTooling) return;
    setSaving(true);
    setAssignMsg(null);
    try {
      await assignPartNumbersAction(activeTooling.id, Array.from(selectedParts));
      setAssignMsg('Números de parte actualizados.');
      router.refresh();
    } catch {
      setAssignMsg('Error al guardar los vínculos.');
    } finally {
      setSaving(false);
    }
  };

  const filteredParts = allPartNumbers.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return p.partNumber.toLowerCase().includes(q) || (p.customer ?? '').toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Nuevo herramental</CardTitle>
          <CardDescription>Agrega un herramental para vincularlo con uno o varios números de parte.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-4">
            <Input name="code" placeholder="Código (ej. H-01)" required maxLength={40} />
            <Input name="name" placeholder="Nombre del herramental" required maxLength={120} />
            <Input name="description" placeholder="Descripción (opcional)" maxLength={240} />
            <Button type="submit">
              <Plus className="h-4 w-4" /> Crear
            </Button>
          </form>
          {createMsg && (
            <p className={`mt-2 text-xs ${createMsg.ok ? 'text-green-700' : 'text-red-600'}`}>
              {createMsg.text}
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Herramentales ({initialToolings.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {initialToolings.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aún no hay herramentales registrados.</p>
            ) : (
              initialToolings.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectTooling(t)}
                  className={`w-full rounded-md px-3 py-2 text-left text-sm transition-colors ${
                    selectedId === t.id ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
                  }`}
                >
                  <p className="font-medium">{t.code}</p>
                  <p
                    className={`truncate text-xs ${
                      selectedId === t.id ? 'text-primary-foreground/80' : 'text-muted-foreground'
                    }`}
                  >
                    {t.name} · {t.partNumbers.length} N/P
                  </p>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              {activeTooling
                ? `Números de parte de ${activeTooling.code}`
                : 'Selecciona un herramental'}
            </CardTitle>
            <CardDescription>
              Un número de parte solo puede pertenecer a un herramental. Si ya estaba en otro, se moverá aquí.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeTooling && (
              <>
                <Input
                  placeholder="Filtrar por número de parte o cliente…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <div className="max-h-80 divide-y overflow-y-auto rounded-md border">
                  {filteredParts.map((p) => {
                    const checked = selectedParts.has(p.partNumber);
                    return (
                      <button
                        key={p.partNumber}
                        type="button"
                        onClick={() => togglePart(p.partNumber)}
                        className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-muted/60"
                      >
                        <span>
                          <span className="font-medium">{p.partNumber}</span>
                          {p.customer && (
                            <span className="ml-2 text-xs text-muted-foreground">{p.customer}</span>
                          )}
                        </span>
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded border ${
                            checked ? 'border-primary bg-primary text-primary-foreground' : 'border-input'
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">
                    {assignMsg ?? `${selectedParts.size} seleccionado(s)`}
                  </span>
                  <Button type="button" onClick={handleSaveParts} disabled={saving}>
                    {saving ? 'Guardando…' : 'Guardar vínculos'}
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}