import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { can, canAny, isRole, PERMISSIONS, ROLES } from './permissions';
import { safeRedirectPath } from './redirect';

describe('permisos por rol', () => {
  it('el admin tiene todos los permisos', () => {
    for (const p of PERMISSIONS) assert.equal(can('admin', p), true, p);
  });

  it('un rol desconocido no tiene ningún permiso (deny-by-default)', () => {
    for (const p of PERMISSIONS) assert.equal(can('hacker', p), false, p);
    assert.equal(isRole('hacker'), false);
  });

  it('solo el admin administra usuarios, catálogos', () => {
    for (const role of ROLES.filter((r) => r !== 'admin')) {
      assert.equal(can(role, 'users:manage'), false, role);
      assert.equal(can(role, 'catalogs:manage'), false, role);
    }
  });

  it('el solicitante solo ve lo propio y no firma ni aprueba', () => {
    assert.equal(can('solicitante', 'orders:read'), false);
    assert.equal(can('solicitante', 'orders:read_own'), true);
    assert.equal(can('solicitante', 'orders:approve'), false);
    assert.equal(can('solicitante', 'orders:execute'), false);
  });

  it('consulta no puede modificar nada', () => {
    for (const p of ['orders:create', 'orders:edit_request', 'orders:assign', 'orders:execute', 'orders:approve', 'orders:cancel'] as const) {
      assert.equal(can('consulta', p), false, p);
    }
  });

  it('canAny funciona con listas', () => {
    assert.equal(canAny('tecnico', ['orders:approve', 'orders:execute']), true);
    assert.equal(canAny('tecnico', ['orders:approve', 'users:manage']), false);
  });
});

describe('safeRedirectPath (anti open-redirect)', () => {
  it('acepta rutas internas', () => {
    assert.equal(safeRedirectPath('/ordenes/12?x=1'), '/ordenes/12?x=1');
  });
  it('rechaza URLs externas y trucos', () => {
    for (const bad of ['https://evil.com', '//evil.com', '/\\evil.com', 'javascript:alert(1)', '', undefined, null]) {
      assert.equal(safeRedirectPath(bad as string | undefined), '/dashboard', String(bad));
    }
  });
});
