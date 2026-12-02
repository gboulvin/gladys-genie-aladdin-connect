// -----------------------------------------------------------------------------
// Garage door devices.
//
// One Gladys device per door of the Aladdin Connect account. The platform id
// is the cloud device id plus the door number (an opener can drive several
// doors), never the label the user gave: external ids are forever.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { DOOR_STATUS } from '../aladdin.js';

export const DEVICE_TYPE = 'garage-door';

export const FEATURE = { STATE: 'state', OPENING: 'opening', BATTERY: 'battery' };

// Gladys shutter state values: the command a user sends and the state we show.
export const SHUTTER_VALUE = { CLOSE: 0, OPEN: 1 };

export const platformIdOf = (door) => `${door.deviceId}-${door.doorNumber}`;

export function doorIds(gladys, door) {
  return gladys.externalIds(DEVICE_TYPE, platformIdOf(door));
}

/** Discovery payload of one door. */
export function buildDoorDevice(gladys, door) {
  const ids = doorIds(gladys, door);
  const features = [
    {
      name: 'Door',
      external_id: ids.feature(FEATURE.STATE),
      category: DEVICE_FEATURE_CATEGORIES.SHUTTER,
      type: DEVICE_FEATURE_TYPES.SHUTTER.STATE,
      min: -1,
      max: 1,
      read_only: false,
      has_feedback: true,
      keep_history: true,
    },
    {
      name: 'Door open',
      external_id: ids.feature(FEATURE.OPENING),
      category: DEVICE_FEATURE_CATEGORIES.OPENING_SENSOR,
      type: DEVICE_FEATURE_TYPES.SENSOR.BINARY,
      min: 0,
      max: 1,
      read_only: true,
      has_feedback: false,
      keep_history: true,
    },
  ];
  if (door.battery !== null) {
    features.push({
      name: 'Backup battery',
      external_id: ids.feature(FEATURE.BATTERY),
      category: DEVICE_FEATURE_CATEGORIES.BATTERY,
      type: DEVICE_FEATURE_TYPES.BATTERY.INTEGER,
      unit: DEVICE_FEATURE_UNITS.PERCENT,
      min: 0,
      max: 100,
      read_only: true,
      has_feedback: false,
      keep_history: true,
    });
  }
  return {
    name: door.name,
    external_id: ids.device,
    // The state comes from the cloud: Gladys asks for a refresh every minute.
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features,
  };
}

export const buildDiscoveredDevices = (gladys, doors) =>
  doors.map((door) => buildDoorDevice(gladys, door));

/** Door target of a status: opening counts as open, closing as closed. */
export function shutterValueOf(status) {
  if (status === DOOR_STATUS.OPEN || status === DOOR_STATUS.OPENING) return SHUTTER_VALUE.OPEN;
  if (status === DOOR_STATUS.CLOSED || status === DOOR_STATUS.CLOSING) return SHUTTER_VALUE.CLOSE;
  return null;
}

/** 1 whenever the door is not fully closed (a moving door is not closed). */
export function openingValueOf(status) {
  if (status === DOOR_STATUS.UNKNOWN) return null;
  return status === DOOR_STATUS.CLOSED ? 0 : 1;
}

/** Feature states to publish for a door (unknown values are skipped). */
export function statesOf(gladys, door) {
  const ids = doorIds(gladys, door);
  const states = [];
  const shutter = shutterValueOf(door.status);
  const opening = openingValueOf(door.status);
  if (shutter !== null) {
    states.push({ device_feature_external_id: ids.feature(FEATURE.STATE), state: shutter });
  }
  if (opening !== null) {
    states.push({ device_feature_external_id: ids.feature(FEATURE.OPENING), state: opening });
  }
  if (door.battery !== null) {
    states.push({ device_feature_external_id: ids.feature(FEATURE.BATTERY), state: door.battery });
  }
  return states;
}
