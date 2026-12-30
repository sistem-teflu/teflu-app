'use client';

import * as React from 'react';
import { CalendarDays, Camera, Clock, KeyRound, Receipt, TrendingUp } from 'lucide-react';
import { ActionForm, Field, SubmitButton } from '@/components/forms/action-form';
import { FormDialog } from '@/components/forms/form-dialog';
import { ImageUploadField } from '@/components/forms/image-upload-field';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { changePasswordAction } from '@/lib/auth/actions';
import { initials } from '@/lib/strings';
import { cn } from '@/lib/utils';
import { removeAvatarAction, updateAvatarAction } from '../controller/avatar-actions';

type ProfileTab = 'resumen' | 'vacaciones' | 'nomina' | 'turnos' | 'desempeno';

const TABS: { key: ProfileTab; label: string }[] = [
  { key: 'resumen', label: 'Resumen' },
  { key: 'vacaciones', label: 'Vacaciones' },
  { key: 'nomina', label: 'Nómina' },
  { key: 'turnos', label: 'Turnos' },
  { key: 'desempeno', label: 'Desempeño' },
];

interface ProfileViewProps {
  user: {
    name: string;
    email: string;
    roleLabel: string;
    avatarUrl: string | null;
    shiftLabel?: string | null;
  };
  forcedPasswordChange: boolean;
}

export function ProfileView({ user, forcedPasswordChange }: ProfileViewProps) {
  const [activeTab, setActiveTab] = React.useState<ProfileTab>('resumen');
  const [avatarDialogOpen, setAvatarDialogOpen] = React.useState(false);
  const [removing, setRemoving] = React.useState(false);
  const [removeMsg, setRemoveMsg] = React.useState<string | null>(null);

  const handleRemoveAvatar = async () => {
    setRemoving(true);
    setRemoveMsg(null);
    const res = await removeAvatarAction();
    setRemoving(false);
    if (res?.ok) {
      setAvatarDialogOpen(false);
    } else if (res?.message) {
      setRemoveMsg(res.message);
    }
  };

  return (
    <div className="space-y-4">
      {forcedPasswordChange && (
        <p
          role="alert"
          className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900"
        >
          Por seguridad debes cambiar tu contraseña antes de usar el sistema.
        </p>
      )}

      {/* Encabezado de perfil (escritorio y móvil) */}
      <div className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm">
        <div className="flex flex-col items-center gap-4 p-6 text-center md:flex-row md:items-center md:justify-between md:text-left">
          {/* Izquierda: Avatar + Nombre + Correo + Badges */}
          <div className="flex flex-col items-center gap-4 md:flex-row md:items-center md:gap-5">
            <div className="relative shrink-0">
              <Avatar className="size-24 border md:size-28">
                {user.avatarUrl && (
                  <AvatarImage src={user.avatarUrl} alt={user.name} className="object-cover" />
                )}
                <AvatarFallback className="text-2xl font-semibold">
                  {initials(user.name)}
                </AvatarFallback>
              </Avatar>

              <Dialog open={avatarDialogOpen} onOpenChange={setAvatarDialogOpen}>
                <DialogTrigger asChild>
                  <button
                    type="button"
                    aria-label="Cambiar foto de perfil"
                    className="absolute bottom-0 right-0 flex size-8 items-center justify-center rounded-full border-2 border-card bg-slate-900 text-white shadow-sm transition-colors hover:bg-slate-800 md:size-9"
                  >
                    <Camera className="size-4" aria-hidden />
                  </button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Foto de perfil</DialogTitle>
                    <DialogDescription>
                      Sube una imagen nueva o elimina la actual.
                    </DialogDescription>
                  </DialogHeader>
                  <ActionForm
                    action={updateAvatarAction}
                    onSuccess={() => setAvatarDialogOpen(false)}
                    className="space-y-4 pt-2"
                  >
                    <ImageUploadField
                      name="image"
                      currentUrl={user.avatarUrl}
                      shape="circle"
                      onRemove={handleRemoveAvatar}
                      removing={removing}
                    />
                    {removeMsg && (
                      <p role="alert" className="text-xs text-destructive">
                        {removeMsg}
                      </p>
                    )}
                    <div className="flex justify-end">
                      <SubmitButton size="sm">Guardar foto</SubmitButton>
                    </div>
                  </ActionForm>
                </DialogContent>
              </Dialog>
            </div>

            <div className="space-y-1.5">
              <h1 className="text-xl font-bold tracking-tight md:text-2xl">{user.name}</h1>
              <p className="break-all text-sm text-muted-foreground">{user.email}</p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1 md:justify-start">
                <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-0.5 text-xs font-medium text-primary">
                  {user.roleLabel}
                </span>
                {user.shiftLabel && (
                  <span className="inline-flex items-center rounded-full bg-muted px-3 py-0.5 text-xs font-medium text-muted-foreground">
                    {user.shiftLabel}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Derecha / abajo en móvil: Cambiar contraseña */}
          <div className="w-full md:w-auto">
            <FormDialog
              defaultOpen={forcedPasswordChange}
              trigger={
                <Button className="w-full border border-input bg-background text-foreground shadow-sm hover:bg-accent hover:text-accent-foreground md:w-auto md:border-transparent md:bg-primary md:text-primary-foreground md:hover:bg-primary/90">
                  <KeyRound className="hidden md:inline-block" aria-hidden />
                  Cambiar contraseña
                </Button>
              }
              title="Cambiar contraseña"
              description="Debe tener de mínimo 4 caracteres."
              action={changePasswordAction}
              submitLabel="Actualizar contraseña"
            >
              <Field label="Contraseña actual" name="currentPassword">
                <Input
                  id="currentPassword"
                  name="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  required
                />
              </Field>
              <Field label="Nueva contraseña" name="newPassword" hint="Mínimo 4 caracteres.">
                <Input
                  id="newPassword"
                  name="newPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={4}
                />
              </Field>
              <Field label="Confirmar nueva contraseña" name="confirmPassword">
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                />
              </Field>
            </FormDialog>
          </div>
        </div>

        {/* Barra de pestañas */}
        <nav
          aria-label="Secciones del perfil"
          className="flex overflow-x-auto border-t px-2 md:px-6"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'shrink-0 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors',
                  active
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Contenido de cada pestaña */}
      {activeTab === 'resumen' && (
        <Card className="max-w-xl">
          <CardHeader>
            <CardTitle>Datos de la cuenta</CardTitle>
            <CardDescription>Información básica asociada a tu acceso.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Nombre</p>
              <p className="font-medium">{user.name}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Correo</p>
              <p className="break-all font-medium">{user.email}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Rol</p>
              <p className="font-medium">{user.roleLabel}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'vacaciones' && (
        <ComingSoonCard
          icon={<CalendarDays className="size-5 text-muted-foreground" aria-hidden />}
          title="Vacaciones"
          description="Próximamente podrás consultar tus días disponibles y enviar solicitudes de vacaciones."
        />
      )}

      {activeTab === 'nomina' && (
        <ComingSoonCard
          icon={<Receipt className="size-5 text-muted-foreground" aria-hidden />}
          title="Nómina"
          description="Próximamente podrás consultar y descargar tus recibos de nómina."
        />
      )}

      {activeTab === 'turnos' && (
        <ComingSoonCard
          icon={<Clock className="size-5 text-muted-foreground" aria-hidden />}
          title="Rol de turnos"
          description="Próximamente podrás consultar tu turno asignado y próximos cambios."
        />
      )}

      {activeTab === 'desempeno' && (
        <ComingSoonCard
          icon={<TrendingUp className="size-5 text-muted-foreground" aria-hidden />}
          title="Desempeño"
          description="Próximamente podrás revisar tu categoría y métricas de eficiencia."
        />
      )}
    </div>
  );
}

function ComingSoonCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
        <div className="flex size-10 items-center justify-center rounded-full bg-muted">
          {icon}
        </div>
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="max-w-md text-sm text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}