// -----------------------------------------------------------------------------
// Door service: owns the cloud client and the last known doors, publishes the
// states, fires the scene trigger on a real change and runs the commands.
// -----------------------------------------------------------------------------

import { createLogger, DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { AladdinClient, AladdinError, DOOR_COMMANDS, DOOR_STATUS } from './aladdin.js';
import { SHUTTER_VALUE, doorIds, platformIdOf, statesOf } from './devices/index.js';
import { text } from './i18n.js';

const logger = createLogger({ name: 'doors' });

// Scene trigger key, as declared in the manifest. Keys are forever.
export const DOOR_STATE_CHANGED_TRIGGER = 'door_state_changed';

const HEARTBEAT_MS = 30 * 60 * 1000;
// Gladys' poll ticks drift: a read due within half a minute runs now.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/** Multi-language message for a failure of the cloud. */
export function errorMessage(err) {
  switch (err instanceof AladdinError ? err.code : 'other') {
    case 'not_configured':
      return text(
        'Enter your Aladdin Connect email and password in the configuration.',
        'Renseignez votre e-mail et mot de passe Aladdin Connect dans la configuration.',
        'Geben Sie E-Mail und Passwort von Aladdin Connect in der Konfiguration ein.',
        'Introduzca su correo y contraseña de Aladdin Connect en la configuración.',
      );
    case 'auth':
      return text(
        'Aladdin Connect refused the email or password.',
        "Aladdin Connect a refusé l'e-mail ou le mot de passe.",
        'Aladdin Connect hat E-Mail oder Passwort abgelehnt.',
        'Aladdin Connect rechazó el correo o la contraseña.',
      );
    case 'network':
      return text(
        'Aladdin Connect cloud unreachable.',
        'Cloud Aladdin Connect injoignable.',
        'Aladdin-Connect-Cloud nicht erreichbar.',
        'Nube de Aladdin Connect inaccesible.',
      );
    default:
      return text(
        'Aladdin Connect returned an error, check the logs.',
        'Aladdin Connect a renvoyé une erreur, consultez les logs.',
        'Aladdin Connect hat einen Fehler gemeldet, prüfen Sie die Logs.',
        'Aladdin Connect devolvió un error, revise los registros.',
      );
  }
}

export class DoorService {
  constructor(
    gladys,
    { clientFactory = (config) => new AladdinClient({ ...camel(config) }) } = {},
  ) {
    this.gladys = gladys;
    this.clientFactory = clientFactory;
    this.client = null;
    this.config = null;
    this.doors = new Map();
    this.lastRefresh = null;
    this.lastError = null;
  }

  configure(config) {
    this.config = config;
    this.client = this.clientFactory(config);
    this.lastRefresh = null;
  }

  get doorList() {
    return [...this.doors.values()];
  }

  /**
   * Read the cloud, publish the changed states and fire the trigger on a
   * settled change (open <-> closed). The first read of a door only records it:
   * a restart is not an event.
   */
  async refresh() {
    let doors;
    try {
      doors = await this.client.listDoors();
    } catch (err) {
      this.lastError = err;
      throw err;
    }
    this.lastError = null;
    this.lastRefresh = Date.now();
    const states = [];
    const events = [];
    for (const door of doors) {
      const id = platformIdOf(door);
      const previous = this.doors.get(id);
      if (
        previous &&
        previous.status !== door.status &&
        (door.status === DOOR_STATUS.OPEN || door.status === DOOR_STATUS.CLOSED)
      ) {
        events.push(door);
      }
      this.doors.set(id, door);
      states.push(...statesOf(this.gladys, door));
    }
    if (states.length > 0) {
      await this.gladys.publishChangedStates(states, { heartbeat: HEARTBEAT_MS });
    }
    // One event per transition, never one per poll (300 events/minute cap).
    for (const door of events) {
      try {
        await this.gladys.publishSceneEvent(DOOR_STATE_CHANGED_TRIGGER, {
          device: doorIds(this.gladys, door).device,
          door: door.name,
          state: door.status,
        });
      } catch (err) {
        logger.error('Scene event publication failed', err);
      }
    }
    return this.doorList;
  }

  /** Poll entry point: honors the configured interval, one read per tick. */
  async poll() {
    const due = this.config.poll_frequency * 1000 - POLL_TOLERANCE_MS;
    if (this.lastRefresh !== null && Date.now() - this.lastRefresh < due) {
      return false;
    }
    await this.refresh();
    return true;
  }

  findDoor(externalDeviceId) {
    return this.doorList.find((door) => doorIds(this.gladys, door).device === externalDeviceId);
  }

  /** Send open/close to one door, by Gladys device external_id. */
  async command(externalDeviceId, command) {
    let door = this.findDoor(externalDeviceId);
    if (!door) {
      await this.refresh().catch(() => {});
      door = this.findDoor(externalDeviceId);
    }
    if (!door) {
      throw new Error(`Unknown garage door ${externalDeviceId}`);
    }
    if (door.online === false) {
      throw new Error(`Garage door ${door.name} is offline`);
    }
    logger.info(`Command ${command} -> ${door.name}`);
    await this.client.sendCommand(door.deviceId, door.doorNumber, command);
    // Feedback: publish the state we asked for, the next poll confirms it.
    const status = command === DOOR_COMMANDS.OPEN ? DOOR_STATUS.OPENING : DOOR_STATUS.CLOSING;
    const updated = { ...door, status };
    this.doors.set(platformIdOf(door), updated);
    await this.gladys.publishChangedStates(statesOf(this.gladys, updated));
    return updated;
  }

  /** Command from the value of the shutter feature (1 open, 0 close). */
  async commandFromValue(externalDeviceId, value) {
    if (value === SHUTTER_VALUE.OPEN) return this.command(externalDeviceId, DOOR_COMMANDS.OPEN);
    if (value === SHUTTER_VALUE.CLOSE) return this.command(externalDeviceId, DOOR_COMMANDS.CLOSE);
    throw new Error(`Unsupported door command ${value}`);
  }
}

function camel(config) {
  return { apiUrl: config.api_url, email: config.email, password: config.password };
}
