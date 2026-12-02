import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AladdinClient, AladdinError, normalizeStatus } from '../src/aladdin.js';

const json = (status, body) => ({
  status,
  ok: status >= 200 && status < 300,
  text: async () => (body === undefined ? '' : JSON.stringify(body)),
});

function client(handler) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return handler(url, init, calls);
  };
  return {
    calls,
    api: new AladdinClient({ apiUrl: 'https://x.test/api/', email: 'e', password: 'p', fetchImpl }),
  };
}

test('normalizeStatus maps unknown values to unknown', () => {
  assert.equal(normalizeStatus(' Open '), 'open');
  assert.equal(normalizeStatus('weird'), 'unknown');
  assert.equal(normalizeStatus(undefined), 'unknown');
});

test('listDoors logs in once, then reuses the token', async () => {
  const { api, calls } = client((url) =>
    url.endsWith('/login')
      ? json(200, { access_token: 't', expires_in: 3600 })
      : json(200, {
          doors: [
            { device_id: 7, door_number: 2, name: 'Left', status: 'CLOSED', battery_level: 55 },
          ],
        }),
  );
  const doors = await api.listDoors();
  await api.listDoors();
  assert.deepEqual(doors, [
    { deviceId: '7', doorNumber: 2, name: 'Left', status: 'closed', battery: 55, online: true },
  ]);
  assert.equal(calls.filter((c) => c.url.endsWith('/login')).length, 1);
  assert.equal(calls[1].init.headers.Authorization, 'Bearer t');
});

test('an expired token is renewed once on a 401', async () => {
  let doorCalls = 0;
  const { api } = client((url) => {
    if (url.endsWith('/login')) return json(200, { access_token: 't' });
    doorCalls += 1;
    return doorCalls === 1 ? json(401) : json(200, { doors: [] });
  });
  assert.deepEqual(await api.listDoors(), []);
  assert.equal(doorCalls, 2);
});

test('bad credentials raise an auth error, a dead network a network error', async () => {
  const bad = client(() => json(401)).api;
  await assert.rejects(bad.listDoors(), (e) => e instanceof AladdinError && e.code === 'auth');
  const down = client(() => {
    throw new Error('ECONNREFUSED');
  }).api;
  await assert.rejects(down.listDoors(), (e) => e.code === 'network');
});

test('an unconfigured client refuses to call the cloud', async () => {
  const api = new AladdinClient({
    apiUrl: 'https://x.test',
    email: '',
    password: '',
    fetchImpl: () => {},
  });
  await assert.rejects(api.listDoors(), (e) => e.code === 'not_configured');
});

test('sendCommand posts the command to the door', async () => {
  const { api, calls } = client((url) =>
    url.endsWith('/login') ? json(200, { access_token: 't' }) : json(200, {}),
  );
  await api.sendCommand('a/b', 1, 'open');
  const last = calls.at(-1);
  assert.equal(last.url, 'https://x.test/api/doors/a%2Fb/1/command');
  assert.deepEqual(JSON.parse(last.init.body), { command: 'open' });
});
