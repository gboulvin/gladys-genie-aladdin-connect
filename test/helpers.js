import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { DoorService } from '../src/service.js';
import { normalizeConfig } from '../src/config.js';

export const config = normalizeConfig({ email: 'a@b.c', password: 'x' });

export const door = (over = {}) => ({
  deviceId: 'abc123',
  doorNumber: 1,
  name: 'Main garage',
  status: 'closed',
  battery: 80,
  online: true,
  ...over,
});

/** Service wired to a scripted client: `client.doors` is what the cloud reports. */
export function makeService(doors = [door()]) {
  const gladys = createFakeGladys();
  const client = {
    configured: true,
    doors,
    commands: [],
    async listDoors() {
      return this.doors.map((d) => ({ ...d }));
    },
    async sendCommand(deviceId, doorNumber, command) {
      this.commands.push({ deviceId, doorNumber, command });
    },
  };
  const service = new DoorService(gladys, { clientFactory: () => client });
  service.configure(config);
  return { gladys, client, service };
}
