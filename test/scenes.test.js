import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { makeService } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);

test('open_door and close_door send the command and return the declared outputs', async () => {
  const { gladys, client, service } = makeService();
  await service.refresh();
  const device = buildDiscoveredDevices(gladys, service.doorList)[0].external_id;
  for (const [key, command, state] of [
    ['open_door', 'open', 'opening'],
    ['close_door', 'close', 'closing'],
  ]) {
    const outputs = await SCENE_ACTIONS[key](service, { fields: { device } });
    assert.deepEqual(outputs, { door: 'Main garage', state });
    assert.equal(client.commands.at(-1).command, command);
    const declared = manifest.scene_actions.find((a) => a.key === key).outputs.map((o) => o.key);
    assert.deepEqual(Object.keys(outputs).sort(), declared.sort());
  }
});

test('a scene action on an unknown door fails', async () => {
  const { service } = makeService();
  await assert.rejects(SCENE_ACTIONS.open_door(service, { fields: { device: 'nope' } }));
});

test('door_state_changed data only carries declared keys', async () => {
  const { gladys, client, service } = makeService();
  await service.refresh();
  client.doors = [{ ...client.doors[0], status: 'open' }];
  await service.refresh();
  const trigger = manifest.scene_triggers.find((t) => t.key === 'door_state_changed');
  const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
  const [{ data }] = gladys.fake.sceneEvents;
  for (const [key, value] of Object.entries(data)) {
    assert.ok(declared.includes(key), `data.${key} undeclared`);
    assert.equal(typeof value, 'string');
  }
  const options = trigger.fields.find((f) => f.key === 'state').options.map((o) => o.value);
  assert.ok(options.includes(data.state));
});
