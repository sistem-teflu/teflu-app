# Órdenes de Ajuste

Panel administrativo (Next.js 15 App Router + Neon + Tailwind + componentes estilo shadcn) para gestionar
órdenes de ajuste de máquinas, con roles, historial de cambios auditable e impresión del formato físico.

## Puesta en marcha

```bash
npm install
npx shadcn@latest add sidebar dialog table dropdown-menu avatar breadcrumb button card badge input label textarea separator --overwrite
cp .env.example .env.local      # llena DATABASE_URL (Neon, versión "pooled") y las SEED_ADMIN_*
npm run db:migrate              # crea tablas, triggers de auditoría y la secuencia de folios
npm run db:seed                 # primer admin + catálogos de ejemplo
npm run dev                     # http://localhost:3000
```

El comando de `shadcn` descarga los componentes oficiales a `src/components/ui/` (la barra lateral es la del bloque *sidebar-07*).
Si el CLI pregunta algo, acepta los valores por defecto. **Es obligatorio**: sin ese paso el proyecto no compila.

El primer admin debe cambiar su contraseña al entrar. Después puedes borrar `SEED_ADMIN_*` de `.env.local`.

**Folio:** la secuencia arranca en 3758 (tu última hoja física es la 3757). Para cambiarlo:
`select setval('work_order_folio_seq', <último folio usado>);`

**Logo:** reemplaza `public/logo.svg` por el logotipo oficial. Nombre/planta/revisión del formato: `src/config/company.ts`.

**Pruebas:** `npm run test` (permisos, flujo de estados, historial, fechas) · `npm run typecheck`.

## Arquitectura (MVC por módulo)

```
src/
  config/modules.ts          ← registro de módulos: el menú se genera de aquí
  lib/                       ← núcleo compartido (db, auth, auditoría, utilidades)
    auth/permissions.ts      ← ÚNICA fuente de verdad de roles y permisos
    auth/dal.ts              ← requireUser / requirePermission (páginas) y requireActor (actions)
    controller.ts            ← handle(): permiso → validar → servicio → mensajes
  modules/<modulo>/
    model/                   ← MODELO: tipos, zod, reglas (workflow), repositorio SQL, servicio
    controller/actions.ts    ← CONTROLADOR: Server Actions
    views/                   ← VISTA: componentes de UI del módulo
  app/                       ← rutas de Next (delgadas: solo componen vista + modelo)
db/migrations/               ← SQL versionado (nunca edites una migración ya aplicada)
```

## Interfaz (shadcn/ui)

- **Layout:** `src/app/(panel)/layout.tsx` usa `SidebarProvider` + `SidebarInset` (estructura de *sidebar-07*: barra que se colapsa a íconos, breadcrumb, menú de usuario). El menú se arma en `src/config/modules.ts`.
- **Formularios = modales:** todos usan `<FormDialog>` (`src/components/forms/form-dialog.tsx`): botón + título + campos + Server Action. Se cierra solo al guardar con éxito y los errores salen dentro del modal.
- **Tablas = DataTable:** `src/components/data-table/data-table.tsx` (TanStack Table). Modo cliente (buscador, orden, paginación, menú de columnas) o modo servidor (`serverPagination`, usado en órdenes y auditoría). Las columnas de cada tabla están en `modules/*/views/*-columns.tsx`.
- **Tema:** colores y radio en `src/app/globals.css` (variables de shadcn). El naranja de la marca es `--primary`.
- Etiquetas de color (estatus): `src/components/common/tone-badge.tsx` sobre el Badge oficial.

## Roles

| Rol | Puede |
|---|---|
| `admin` | Todo, incluye usuarios, catálogos y auditoría |
| `supervisor` | Ver todas, crear, editar solicitud, asignar, firmar/cerrar como jefe inmediato, cancelar, auditoría |
| `tecnico` | Ver todas, iniciar y capturar ajustes que le asignaron, firmar como personal de ajuste |
| `solicitante` | Crear y ver solo sus órdenes, editarlas mientras estén abiertas |
| `consulta` | Solo lectura, historial e impresión |

Se editan en `src/lib/auth/permissions.ts` (matriz `ROLE_PERMISSIONS`).

## Flujo de una orden

`abierta → en_proceso → terminada (firma técnico) → cerrada (firma jefe)`; `cancelada` desde abierta o en proceso;
el jefe puede reabrir una terminada (con motivo). Una orden **cerrada o cancelada no se puede modificar ni borrar**
(lo impide el código y, además, un trigger en la base de datos).

## Seguridad incluida

- Contraseñas con scrypt + sal; mensajes de login genéricos; bloqueo de 15 min tras 5 intentos fallidos.
- Sesiones en BD con token aleatorio (se guarda solo su hash), cookie `httpOnly` + `SameSite=Lax` (+ `__Host-` y `Secure` en producción); caducidad por inactividad (12 h) y absoluta (7 d).
- Cambiar contraseña, rol o estado cierra las sesiones abiertas del usuario.
- Autorización en el servidor en **cada** página y **cada** Server Action (el middleware solo es una barrera optimista).
- Validación con zod en servidor, SQL siempre parametrizado, anti open-redirect, cabeceras de seguridad (CSP, HSTS, X-Frame-Options…).
- Bloqueo optimista (`version`): si dos personas editan a la vez, la segunda recibe un aviso en vez de pisar datos.

## Auditoría

Cada cambio se guarda **en la misma transacción** que la operación, con quién, cuándo y el antes → después de cada campo.
La tabla `audit_log` es *append-only* (triggers bloquean UPDATE/DELETE/TRUNCATE) y está **encadenada con hashes**:
en *Admin → Auditoría → Verificar integridad* se detecta si alguien alteró registros directamente en la base de datos.
Cada impresión también queda registrada (quién y cuántas copias).

## Impresión

`/ordenes/<folio>/imprimir` reproduce la hoja física (media carta horizontal, original y copia, firmas electrónicas con nombre y fecha).
En el diálogo de impresión: tamaño 8.5 × 5.5 in (o media carta), márgenes “Ninguno”, desactivar encabezados y pies.
Para mover/agregar campos de la hoja edita `src/modules/orders/views/print-sheet.tsx`.

## Cómo agregar un módulo nuevo

1. Permisos nuevos en `src/lib/auth/permissions.ts` y asígnalos a los roles.
2. Copia `src/modules/orders/` como base (`model/`, `controller/`, `views/`).
3. Páginas en `src/app/(panel)/<ruta>/`.
4. Una línea en `src/config/modules.ts` → aparece en el menú solo para los roles con permiso.
5. Si necesita tablas: nueva migración `db/migrations/002_xxx.sql`. Para auditar, usa `writeAudit(tx, …)` dentro de la transacción.

## Despliegue (Vercel + Neon)

Define `DATABASE_URL` y `NEXT_PUBLIC_APP_TIMEZONE` en el proyecto, ejecuta `npm run db:migrate` y `npm run db:seed` una vez
apuntando a la base de producción. Sirve siempre por HTTPS.
