import { CheckCheck, Pencil, PenLine, Play, RotateCcw, Save, UserCheck, XCircle } from 'lucide-react';
import { ConfirmSubmitButton, Field, SubmitButton } from '@/components/forms/action-form';
import { FormDialog } from '@/components/forms/form-dialog';
import { NativeSelect } from '@/components/forms/native-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toLocalInput } from '@/lib/datetime';
import {
  approveAction,
  assignAction,
  cancelAction,
  editRequestAction,
  executionAction,
  reopenAction,
  startAction,
} from '../controller/actions';
import type { WorkOrder } from '../model/types';
import type { OrderAction } from '../model/workflow';
import { PartsEditor } from './parts-editor';
import { RequestFields, type CatalogOptions } from './request-fields';

function OrderIdentity({ order }: { order: WorkOrder }) {
  return (
    <>
      <input type="hidden" name="folio" value={order.folio} />
      <input type="hidden" name="version" value={order.version} />
    </>
  );
}

interface OrderActionBarProps {
  order: WorkOrder;
  allowed: OrderAction[];
  catalogs: CatalogOptions;
  assignable: Array<{ id: string; name: string }>;
}

export function OrderActionBar({ order, allowed, catalogs, assignable }: OrderActionBarProps) {
  const has = (action: OrderAction) => allowed.includes(action);
  if (allowed.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {has('start') && (
        <FormDialog
          trigger={
            <Button>
              <Play /> Iniciar ajuste
            </Button>
          }
          title="Iniciar ajuste"
          description="Quedarás como responsable si la orden no tiene uno asignado."
          action={startAction}
          submitLabel="Iniciar ajuste"
        >
          <OrderIdentity order={order} />
          <Field label="Hora de inicio" name="startedAt" hint="Déjala vacía para usar la hora actual.">
            <Input id="startedAt" name="startedAt" type="datetime-local" />
          </Field>
        </FormDialog>
      )}

      {(has('save_execution') || has('finish')) && (
        <FormDialog
          trigger={
            <Button>
              <PenLine /> Capturar ajuste
            </Button>
          }
          title="Captura del ajuste"
          description="Guarda el avance las veces que necesites; al terminar firmas como personal de ajuste."
          action={executionAction}
          size="lg"
          footer={
            <>
              <SubmitButton name="intent" value="save" variant="outline">
                <Save /> Guardar avance
              </SubmitButton>
              <ConfirmSubmitButton
                name="intent"
                value="finish"
                confirmText="Al terminar firmarás la orden como personal de ajuste y ya no podrás editarla. ¿Continuar?"
              >
                <CheckCheck /> Terminar y firmar
              </ConfirmSubmitButton>
            </>
          }
        >
          <OrderIdentity order={order} />
          <Field label="Actividades realizadas" name="activities">
            <Textarea id="activities" name="activities" rows={5} defaultValue={order.activities ?? ''} maxLength={4000} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Hora de inicio" name="startedAt">
              <Input id="startedAt" name="startedAt" type="datetime-local" defaultValue={toLocalInput(order.startedAt)} />
            </Field>
            <Field label="Hora de término" name="finishedAt">
              <Input id="finishedAt" name="finishedAt" type="datetime-local" defaultValue={toLocalInput(order.finishedAt)} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
            <Field label="Piezas de scrap" name="scrapQty">
              <Input
                id="scrapQty"
                name="scrapQty"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                defaultValue={order.scrapQty || ''}
                placeholder="0"
              />
            </Field>
            <Field label="Defecto de las piezas" name="defectReason">
              <Input
                id="defectReason"
                name="defectReason"
                type="text"
                maxLength={300}
                defaultValue={order.defectReason ?? ''}
                placeholder="Describe el defecto (si aplica)"
              />
            </Field>
          </div>
          <PartsEditor initial={order.parts} />
        </FormDialog>
      )}

      {has('approve') && (
        <FormDialog
          trigger={
            <Button>
              <CheckCheck /> Firmar y cerrar
            </Button>
          }
          title="Firma del jefe inmediato"
          description="Al firmar, la orden se cierra y ya no podrá modificarse."
          action={approveAction}
          submitLabel="Firmar y cerrar orden"
        >
          <OrderIdentity order={order} />
          <p className="text-sm text-muted-foreground">
            Revisa la ficha de la orden antes de firmar. Tu nombre y la fecha quedarán registrados como firma.
          </p>
        </FormDialog>
      )}

      {has('reopen') && (
        <FormDialog
          trigger={
            <Button variant="outline">
              <RotateCcw /> Regresar a proceso
            </Button>
          }
          title="Regresar a proceso"
          description="Se anula la firma del personal de ajuste y la orden vuelve a edición."
          action={reopenAction}
          submitLabel="Reabrir"
        >
          <OrderIdentity order={order} />
          <Field label="Motivo" name="reason">
            <Textarea id="reason" name="reason" rows={3} required minLength={5} maxLength={500} />
          </Field>
        </FormDialog>
      )}

      {has('assign') && (
        <FormDialog
          trigger={
            <Button variant="outline">
              <UserCheck /> Asignar responsable
            </Button>
          }
          title="Responsable de ajuste"
          action={assignAction}
          submitLabel="Asignar"
        >
          <OrderIdentity order={order} />
          <Field label="Asignar a" name="responsibleId">
            <NativeSelect id="responsibleId" name="responsibleId" required defaultValue={order.responsibleId ?? ''}>
              <option value="" disabled>
                Selecciona…
              </option>
              {assignable.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </FormDialog>
      )}

      {has('edit_request') && (
        <FormDialog
          trigger={
            <Button variant="outline">
              <Pencil /> Editar solicitud
            </Button>
          }
          title="Editar solicitud"
          description="Solo se puede editar mientras la orden está abierta."
          action={editRequestAction}
          submitLabel="Guardar cambios"
          size="lg"
        >
          <OrderIdentity order={order} />
          <RequestFields
            options={catalogs}
            defaults={{
              requesterName: order.requesterName,
              machineCode: order.machineCode,
              proceso: order.proceso,
              turno: order.turno,
              partNumber: order.partNumber,
              stopCause: order.stopCause,
              description: order.description,
            }}
          />
        </FormDialog>
      )}

      {has('cancel') && (
        <FormDialog
          trigger={
            <Button variant="outline" className="text-destructive hover:text-destructive">
              <XCircle /> Cancelar orden
            </Button>
          }
          title="Cancelar orden"
          description="La orden quedará cancelada y no podrá reabrirse."
          action={cancelAction}
          submitLabel="Cancelar orden"
          submitVariant="destructive"
        >
          <OrderIdentity order={order} />
          <Field label="Motivo de la cancelación" name="reason">
            <Textarea id="reason" name="reason" rows={3} required minLength={5} maxLength={500} />
          </Field>
        </FormDialog>
      )}
    </div>
  );
}