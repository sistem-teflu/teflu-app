import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { diffObjects, normalizeValue } from './audit';

describe('diffObjects (historial de cambios)', () => {
  const fields = ['status', 'activities', 'parts', 'startedAt'] as const;

  it('solo reporta los campos que cambiaron', () => {
    const changes = diffObjects({ status: 'abierta', activities: null }, { status: 'en_proceso', activities: null }, fields);
    assert.deepEqual(changes, { status: { from: 'abierta', to: 'en_proceso' } });
  });

  it('en una creación (before = null) reporta los campos con valor', () => {
    const changes = diffObjects(null, { status: 'abierta', activities: null }, fields);
    assert.deepEqual(Object.keys(changes), ['status']);
  });

  it('ignora campos que no están en la lista auditable', () => {
    const changes = diffObjects({ version: 1, status: 'a' }, { version: 2, status: 'a' }, fields);
    assert.deepEqual(changes, {});
  });

  it('compara fechas por valor, no por referencia', () => {
    const a = new Date('2026-10-29T17:05:00Z');
    const b = new Date('2026-10-29T17:05:00Z');
    assert.deepEqual(diffObjects({ startedAt: a }, { startedAt: b }, fields), {});
    const c = new Date('2026-10-29T18:00:00Z');
    assert.equal(Object.keys(diffObjects({ startedAt: a }, { startedAt: c }, fields)).length, 1);
  });

  it('compara arreglos y objetos sin importar el orden de las llaves', () => {
    const before = { parts: [{ qty: 2, description: 'Lainas' }] };
    const same = { parts: [{ description: 'Lainas', qty: 2 }] };
    const other = { parts: [{ qty: 3, description: 'Lainas' }] };
    assert.deepEqual(diffObjects(before, same, fields), {});
    assert.equal(Object.keys(diffObjects(before, other, fields)).length, 1);
  });

  it('undefined y null son lo mismo', () => {
    assert.deepEqual(diffObjects({ activities: undefined }, { activities: null }, fields), {});
  });
});

describe('normalizeValue', () => {
  it('ordena llaves y convierte fechas a ISO', () => {
    assert.deepEqual(normalizeValue({ b: 1, a: new Date('2026-01-01T00:00:00Z') }), { a: '2026-01-01T00:00:00.000Z', b: 1 });
  });
});
