// -----------------------------------------------------------------------------
// Entry point: SDK wiring only. The cloud and device logic lives in src/.
// Handlers are registered BEFORE connect().
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { AladdinError } from './src/aladdin.js';
import { normalizeConfig } from './src/config.js';
import { buildDiscoveredDevices } from './src/devices/index.js';
import { DoorService, errorMessage } from './src/service.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';
import { text } from './src/i18n.js';

const gladys = new GladysIntegration();
const service = new DoorService(gladys);
service.configure(normalizeConfig());

// Read the cloud and report the application-level status shown in Gladys.
async function refreshDoors() {
  try {
    await service.refresh();
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error('Aladdin Connect refresh failed', err.message);
    await gladys.setConnectionStatus(false, errorMessage(err)).catch(() => {});
    throw err;
  }
  refreshWidgets(gladys);
}

// --- Discovery ---------------------------------------------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> reading the doors of the account');
  await refreshDoors();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, service.doorList));
});

// --- Command: open / close ---------------------------------------------------
gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  await service.commandFromValue(device.external_id, value);
  refreshWidgets(gladys);
});

// --- Polling -----------------------------------------------------------------
gladys.onPoll(async () => {
  if (
    await service.poll().then(
      () => true,
      () => false,
    )
  ) {
    await gladys.setConnectionStatus(true);
    refreshWidgets(gladys);
  } else if (service.lastError) {
    await gladys.setConnectionStatus(false, errorMessage(service.lastError)).catch(() => {});
  }
});

// --- Manifest action: test the connection ------------------------------------
gladys.onAction('test_connection', async () => {
  try {
    const doors = await service.refresh();
    await gladys.setConnectionStatus(true);
    return text(
      `Connected: ${doors.length} garage door(s) found.`,
      `Connecté : ${doors.length} porte(s) de garage trouvée(s).`,
      `Verbunden: ${doors.length} Garagentor(e) gefunden.`,
      `Conectado: ${doors.length} puerta(s) de garaje encontrada(s).`,
    );
  } catch (err) {
    return errorMessage(err);
  }
});

// --- Scene actions and widgets -----------------------------------------------
for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(key, (fields) => handler(service, { fields }));
}
for (const [key, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(key, (request) => widget.get(gladys, { ...request, service }));
  gladys.onWidgetAction(key, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, service }),
  );
}

// --- Configuration -----------------------------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  service.configure(normalizeConfig(newConfig));
  await refreshDoors().catch(() => {});
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    service.configure(normalizeConfig(await gladys.getConfig()));
    if (!service.client.configured) {
      await gladys.setConnectionStatus(false, errorMessage(new AladdinError('not_configured', '')));
      return;
    }
    await refreshDoors();
    // Republish: idempotent upsert by external_id.
    await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, service.doorList));
  } catch (err) {
    logger.error('Post-connection initialization failed', err.message);
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Genie Aladdin Connect integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
