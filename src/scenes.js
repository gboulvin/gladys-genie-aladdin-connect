// -----------------------------------------------------------------------------
// Scene actions: open or close a garage door from a scene.
//
// `fields` arrive resolved (`device` is the chosen device external_id). The
// outputs are scalars declared in the manifest. Throwing fails THIS action
// only. Never fire a scene event as a consequence of an action: the trigger
// is fired by the service when the door REALLY changes state.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { DOOR_COMMANDS } from './aladdin.js';

const logger = createLogger({ name: 'scenes' });

const run =
  (command) =>
  async (service, { fields }) => {
    logger.info(`Scene action ${command} <- ${fields.device}`);
    const door = await service.command(fields.device, command);
    return { door: door.name, state: door.status };
  };

export const SCENE_ACTIONS = {
  open_door: run(DOOR_COMMANDS.OPEN),
  close_door: run(DOOR_COMMANDS.CLOSE),
};
