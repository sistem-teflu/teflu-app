import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { OrderStatus } from './types';
import { allowedActions, canDo, canView, isFinal, type Actor, type OrderState } from './workflow';

const admin: Actor = { id: 'admin-1', role: 'admin' };
const boss: Actor = { id: 'boss-1', role: 'supervisor' };
const tech: Actor = { id: 'tech-1', role: 'tecnico' };
const otherTech: Actor = { id: 'tech-2', role: 'tecnico' };
const requester: Actor = { id: 'req-1', role: 'solicitante' };
const otherRequester: Actor = { id: 'req-2', role: 'solicitante' };
const viewer: Actor = { id: 'view-1', role: 'consulta' };

/** Orden de prueba creada por `requester`, con responsable `tech`. */
const order = (status: OrderStatus, overrides: Partial<OrderState> = {}): OrderState => ({
  status,
  requestedBy: requester.id,
  responsibleId: tech.id,
  ...overrides,
});

describe('visibilidad', () => {
  it('el solicitante solo ve sus órdenes', () => {
    assert.equal(canView(requester, order('abierta')), true);
    assert.equal(canView(otherRequester, order('abierta')), false);
  });
  it('técnico, supervisor y consulta ven todas', () => {
    for (const a of [tech, boss, viewer, admin]) assert.equal(canView(a, order('abierta')), true);
  });
  it('sin visibilidad no hay ninguna acción', () => {
    assert.deepEqual(allowedActions(otherRequester, order('abierta')), []);
  });
});

describe('flujo normal', () => {
  it('abierta: el responsable puede iniciar, otro técnico no', () => {
    assert.equal(canDo(tech, order('abierta'), 'start'), true);
    assert.equal(canDo(otherTech, order('abierta'), 'start'), false);
  });
  it('abierta sin responsable: cualquier técnico puede tomarla', () => {
    assert.equal(canDo(otherTech, order('abierta', { responsibleId: null }), 'start'), true);
  });
  it('en proceso: solo el responsable captura y termina', () => {
    assert.equal(canDo(tech, order('en_proceso'), 'save_execution'), true);
    assert.equal(canDo(tech, order('en_proceso'), 'finish'), true);
    assert.equal(canDo(otherTech, order('en_proceso'), 'finish'), false);
  });
  it('terminada: solo quien tiene orders:approve firma o reabre', () => {
    assert.equal(canDo(boss, order('terminada'), 'approve'), true);
    assert.equal(canDo(boss, order('terminada'), 'reopen'), true);
    assert.equal(canDo(tech, order('terminada'), 'approve'), false);
    assert.equal(canDo(requester, order('terminada'), 'approve'), false);
  });
  it('nadie firma antes de tiempo', () => {
    assert.equal(canDo(boss, order('abierta'), 'approve'), false);
    assert.equal(canDo(boss, order('en_proceso'), 'approve'), false);
  });
});

describe('edición de la solicitud', () => {
  it('solo mientras está abierta', () => {
    assert.equal(canDo(requester, order('abierta'), 'edit_request'), true);
    assert.equal(canDo(requester, order('en_proceso'), 'edit_request'), false);
  });
  it('el solicitante edita solo las suyas', () => {
    assert.equal(canDo(otherRequester, order('abierta'), 'edit_request'), false);
  });
  it('consulta nunca edita', () => {
    assert.equal(canDo(viewer, order('abierta'), 'edit_request'), false);
  });
});

describe('estados finales', () => {
  for (const status of ['cerrada', 'cancelada'] as const) {
    it(`${status}: nadie puede hacer nada, ni el admin`, () => {
      assert.equal(isFinal(status), true);
      assert.deepEqual(allowedActions(admin, order(status)), []);
      assert.deepEqual(allowedActions(boss, order(status)), []);
    });
  }
  it('cancelar solo es posible en abierta o en proceso', () => {
    assert.equal(canDo(boss, order('abierta'), 'cancel'), true);
    assert.equal(canDo(boss, order('en_proceso'), 'cancel'), true);
    assert.equal(canDo(boss, order('terminada'), 'cancel'), false);
    assert.equal(canDo(tech, order('abierta'), 'cancel'), false);
  });
});
