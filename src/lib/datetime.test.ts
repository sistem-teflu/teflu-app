import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatDate, formatDateTime, formatTime, toLocalInput, zonedLocalToDate } from './datetime';

const MX = 'America/Mexico_City';

describe('fechas en la zona horaria de la planta', () => {
  it('convierte hora local de CDMX (UTC-6, sin horario de verano) a UTC', () => {
    assert.equal(zonedLocalToDate('2026-10-29T11:05', MX).toISOString(), '2026-10-29T17:05:00.000Z');
    assert.equal(zonedLocalToDate('2026-07-01T00:00', MX).toISOString(), '2026-07-01T06:00:00.000Z');
  });

  it('respeta el horario de verano en zonas que lo usan', () => {
    assert.equal(zonedLocalToDate('2026-07-01T12:00', 'America/New_York').toISOString(), '2026-07-01T16:00:00.000Z');
    assert.equal(zonedLocalToDate('2026-01-15T12:00', 'America/New_York').toISOString(), '2026-01-15T17:00:00.000Z');
  });

  it('ida y vuelta: toLocalInput(zonedLocalToDate(x)) === x', () => {
    for (const local of ['2026-10-29T11:05', '2026-01-01T00:00', '2026-12-31T23:59']) {
      assert.equal(toLocalInput(zonedLocalToDate(local, MX), MX), local);
    }
  });

  it('formatea fecha y hora como en la hoja física', () => {
    const d = new Date('2026-10-29T17:05:00Z');
    assert.equal(formatDate(d, MX), '29/10/2026');
    assert.equal(formatTime(d, MX), '11:05');
    assert.equal(formatDateTime(d, MX), '29/10/2026 11:05');
  });

  it('valores vacíos', () => {
    assert.equal(formatDate(null), '—');
    assert.equal(formatTime(undefined), '—');
    assert.equal(toLocalInput(null), '');
  });

  it('rechaza texto inválido', () => {
    assert.throws(() => zonedLocalToDate('29/10/2026 11:05', MX));
  });
});
