import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { GARAGE_DOORS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { door, makeService } from './helpers.js';

const widget = WIDGETS[GARAGE_DOORS_WIDGET];
const get = (gladys, service) => widget.get(gladys, { settings: {}, language: 'en', service });

test('the empty content explains what to do and is valid', async () => {
  const { gladys, service } = makeService();
  const content = await get(gladys, service);
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the content lists every door and is rendered exactly as sent', async () => {
  const { gladys, service } = makeService([
    door(),
    door({ doorNumber: 2, name: 'Workshop', status: 'open' }),
    door({ doorNumber: 3, name: 'Offline one', online: false }),
  ]);
  await service.refresh();
  const content = await get(gladys, service);
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].items.length, 3);
  assert.equal(content.components.filter((c) => c.type === 'button').length, 3);
});

test('the buttons offer the opposite command and open asks to confirm', async () => {
  const { gladys, service } = makeService([door(), door({ doorNumber: 2, status: 'open' })]);
  await service.refresh();
  const buttons = (await get(gladys, service)).components.filter((c) => c.type === 'button');
  assert.equal(buttons[0].action.params.command, 'open');
  assert.equal(buttons[0].action.confirm, true);
  assert.equal(buttons[1].action.params.command, 'close');
});

test('every button action is handled and answers a short toast', async () => {
  const { gladys, client, service } = makeService();
  await service.refresh();
  for (const { action } of (await get(gladys, service)).components.filter(
    (c) => c.type === 'button',
  )) {
    const message = await widget.action(gladys, {
      actionKey: action.key,
      params: action.params,
      service,
    });
    assert.ok(message.en && message.en.length <= 200);
  }
  assert.equal(client.commands.length, 1);
});

test('an unknown widget action or command fails', async () => {
  const { gladys, service } = makeService();
  await assert.rejects(
    widget.action(gladys, { actionKey: 'x', params: {}, service }),
    /Unknown widget action/,
  );
  await assert.rejects(
    widget.action(gladys, { actionKey: 'door_1', params: { command: 'explode' }, service }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const { gladys } = makeService();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
