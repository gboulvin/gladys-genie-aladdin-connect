import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices, openingValueOf, shutterValueOf } from '../src/devices/index.js';
import { DOOR_STATE_CHANGED_TRIGGER, errorMessage } from '../src/service.js';
import { AladdinError } from '../src/aladdin.js';
import { door, makeService } from './helpers.js';

test('Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(
    buildDiscoveredDevices(gladys, [door(), door({ doorNumber: 2 })]),
  );
  assert.equal(gladys.fake.discoveredDevices.length, 2);
});

test('every feature carries the columns Gladys needs to create it', () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, [door()])) {
    for (const feature of device.features) {
      assert.ok(feature.name, 'name');
      assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max));
      assert.ok(feature.min <= feature.max);
      assert.equal(typeof feature.read_only, 'boolean');
      assert.equal(typeof feature.has_feedback, 'boolean');
    }
  }
});

test('the battery feature only exists for an opener that reports one', () => {
  const gladys = createFakeGladys();
  const [withBattery] = buildDiscoveredDevices(gladys, [door()]);
  const [without] = buildDiscoveredDevices(gladys, [door({ battery: null })]);
  assert.equal(withBattery.features.length, 3);
  assert.equal(without.features.length, 2);
});

test('external ids derive from the cloud ids, never from the name', () => {
  const gladys = createFakeGladys();
  const [a] = buildDiscoveredDevices(gladys, [door({ name: 'Renamed' })]);
  const [b] = buildDiscoveredDevices(gladys, [door({ name: 'Other' })]);
  assert.equal(a.external_id, b.external_id);
  const [c] = buildDiscoveredDevices(gladys, [door({ doorNumber: 2 })]);
  assert.notEqual(a.external_id, c.external_id);
});

test('status mapping: moving doors count as not closed', () => {
  assert.equal(shutterValueOf('opening'), 1);
  assert.equal(shutterValueOf('closing'), 0);
  assert.equal(shutterValueOf('unknown'), null);
  assert.equal(openingValueOf('closing'), 1);
  assert.equal(openingValueOf('closed'), 0);
  assert.equal(openingValueOf('unknown'), null);
});

test('refresh publishes the states, the first read fires no event', async () => {
  const { gladys, service } = makeService();
  await service.refresh();
  assert.equal(gladys.fake.states.length, 3);
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('a settled change fires one event, a repeat or a moving state none', async () => {
  const { gladys, client, service } = makeService();
  await service.refresh();
  client.doors = [door({ status: 'opening' })];
  await service.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 0, 'opening is not settled');
  client.doors = [door({ status: 'open' })];
  await service.refresh();
  await service.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, DOOR_STATE_CHANGED_TRIGGER);
  assert.equal(event.data.state, 'open');
  assert.equal(event.data.door, 'Main garage');
});

test('poll honors the configured interval', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const { service } = makeService();
  assert.equal(await service.poll(), true);
  t.mock.timers.tick(10_000);
  assert.equal(await service.poll(), false, 'second door polled in the same tick');
  t.mock.timers.tick(55_000);
  assert.equal(await service.poll(), true);
});

test('a failing cloud keeps the last doors and reports the error', async () => {
  const { client, service } = makeService();
  await service.refresh();
  client.listDoors = async () => {
    throw new AladdinError('network', 'down');
  };
  await assert.rejects(service.refresh());
  assert.equal(service.doorList.length, 1);
  assert.ok(errorMessage(service.lastError).fr);
});

test('commands reach the cloud and publish the expected state', async () => {
  const { gladys, client, service } = makeService();
  await service.refresh();
  const id =
    service.doorList.length && buildDiscoveredDevices(gladys, service.doorList)[0].external_id;
  await service.commandFromValue(id, 1);
  assert.deepEqual(client.commands, [{ deviceId: 'abc123', doorNumber: 1, command: 'open' }]);
  assert.equal(service.doorList[0].status, 'opening');
  await assert.rejects(service.commandFromValue(id, 5), /Unsupported/);
  await assert.rejects(service.command('nope', 'open'), /Unknown garage door/);
});

test('an offline door refuses commands', async () => {
  const { gladys, service } = makeService([door({ online: false })]);
  await service.refresh();
  const id = buildDiscoveredDevices(gladys, service.doorList)[0].external_id;
  await assert.rejects(service.command(id, 'open'), /offline/);
});
