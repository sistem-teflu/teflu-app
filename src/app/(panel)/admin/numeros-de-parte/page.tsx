import type { Metadata } from 'next';
import { Plus } from 'lucide-react';
import { Field } from '@/components/forms/action-form';
import { FormDialog } from '@/components/forms/form-dialog';
import { NativeSelect } from '@/components/forms/native-select';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { requirePermission } from '@/lib/auth/dal';
import { listCatalog } from '@/modules/orders/model/repository';
import { createPartNumberAction } from '@/modules/part-numbers/controller/actions';
import { listPartNumbers } from '@/modules/part-numbers/model/repository';
import { PartNumbersTable } from '@/modules/part-numbers/views/part-numbers-table';

export const metadata: Metadata = { title: 'Números de parte' };

export default async function PartNumbersPage() {
  await requirePermission(['catalogs:manage']);
  const [rows, machines] = await Promise.all([listPartNumbers(), listCatalog('maquina')]);

  return (
    <>
      <PageHeader
        title="Números de parte"
        description="Catálogo de números de parte, cliente, máquina asignada, tiempo ciclo y meta por hora."
        actions={
          <FormDialog
            trigger={
              <Button>
                <Plus /> Nuevo número de parte
              </Button>
            }
            title="Nuevo número de parte"
            action={createPartNumberAction}
            submitLabel="Guardar"
            size="lg"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Cliente" name="customer">
                <Input id="customer" name="customer" placeholder="Ej. Tesla" required maxLength={120} />
              </Field>
              <Field label="Número de parte" name="partNumber">
                <Input id="partNumber" name="partNumber" placeholder="Ej. 2071154-00-D" required maxLength={80} />
              </Field>
              <Field label="Máquina" name="machineCode">
                <NativeSelect id="machineCode" name="machineCode" required defaultValue="">
                  <option value="" disabled>
                    Selecciona una máquina…
                  </option>
                  {machines.map((m) => (
                    <option key={m.code} value={m.code}>
                      {m.code === m.label ? m.code : `${m.code} — ${m.label}`}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Tipo de máquina" name="machineType">
                <NativeSelect id="machineType" name="machineType" required defaultValue="principal">
                  <option value="principal">Principal</option>
                  <option value="opcional">Opcional</option>
                </NativeSelect>
              </Field>
              <Field label="Tiempo ciclo (seg)" name="cycleTime">
                <Input id="cycleTime" name="cycleTime" type="number" step="0.01" min="0.01" required placeholder="0.00" />
              </Field>
              <Field label="Meta x hora (RATE)" name="ratePerHour">
                <Input id="ratePerHour" name="ratePerHour" type="number" step="0.01" min="0.01" required placeholder="0" />
              </Field>
            </div>
          </FormDialog>
        }
      />

      <PartNumbersTable rows={rows} machines={machines} />
    </>
  );
}