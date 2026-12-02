// -----------------------------------------------------------------------------
// Dashboard widget: state of the garage doors, with an open/close shortcut.
//
// The content is declarative (no HTML). Button `params` are declared here and
// sent back as-is: the handler never receives free user input.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { DOOR_COMMANDS, DOOR_STATUS } from './aladdin.js';
import { doorIds } from './devices/index.js';
import { text } from './i18n.js';

const logger = createLogger({ name: 'widgets' });

export const GARAGE_DOORS_WIDGET = 'garage_doors';

// Content limits: 10 status rows, and a few buttons to stay under the budget.
const MAX_DOORS = 4;

const STATUS = {
  [DOOR_STATUS.OPEN]: [text('Open', 'Ouverte', 'Offen', 'Abierta'), WIDGET_COLORS.WARNING],
  [DOOR_STATUS.CLOSED]: [text('Closed', 'Fermée', 'Geschlossen', 'Cerrada'), WIDGET_COLORS.SUCCESS],
  [DOOR_STATUS.OPENING]: [text('Opening', 'Ouverture', 'Öffnet', 'Abriendo'), WIDGET_COLORS.INFO],
  [DOOR_STATUS.CLOSING]: [text('Closing', 'Fermeture', 'Schließt', 'Cerrando'), WIDGET_COLORS.INFO],
  [DOOR_STATUS.UNKNOWN]: [
    text('Unknown', 'Inconnu', 'Unbekannt', 'Desconocido'),
    WIDGET_COLORS.NEUTRAL,
  ],
};

const OFFLINE = text('Offline', 'Hors ligne', 'Offline', 'Sin conexión');

export const WIDGETS = {
  [GARAGE_DOORS_WIDGET]: {
    async get(gladys, { service }) {
      logger.debug(`onWidgetGet <- ${GARAGE_DOORS_WIDGET}`);
      const doors = service.doorList.slice(0, MAX_DOORS);
      if (doors.length === 0) {
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              text: text(
                'No garage door yet: configure the integration, then add the doors from Discovery.',
                "Aucune porte pour l'instant : configurez l'intégration puis ajoutez les portes depuis la découverte.",
                'Noch keine Garagentür: Integration konfigurieren und Türen über die Suche hinzufügen.',
                'Aún no hay puertas: configure la integración y añada las puertas desde el descubrimiento.',
              ),
            },
          ],
        };
      }
      const items = doors.map((door) => {
        const [value, color] = door.online ? STATUS[door.status] : [OFFLINE, WIDGET_COLORS.DANGER];
        return { label: door.name.slice(0, 40), icon: 'home', value, color };
      });
      const buttons = doors.map((door, index) => {
        const opening = door.status === DOOR_STATUS.CLOSED || door.status === DOOR_STATUS.CLOSING;
        const label = opening
          ? text(
              `Open ${door.name}`,
              `Ouvrir ${door.name}`,
              `${door.name} öffnen`,
              `Abrir ${door.name}`,
            )
          : text(
              `Close ${door.name}`,
              `Fermer ${door.name}`,
              `${door.name} schließen`,
              `Cerrar ${door.name}`,
            );
        return {
          type: 'button',
          label: Object.fromEntries(Object.entries(label).map(([k, v]) => [k, v.slice(0, 40)])),
          icon: opening ? 'arrow-up' : 'arrow-down',
          style: opening ? 'secondary' : 'primary',
          action: {
            key: `door_${index + 1}`,
            // Opening a door is a physical act: ask for a confirmation.
            confirm: opening,
            params: {
              device: doorIds(gladys, door).device,
              command: opening ? DOOR_COMMANDS.OPEN : DOOR_COMMANDS.CLOSE,
            },
          },
        };
      });
      return { ttl_seconds: 60, components: [{ type: 'status', items }, ...buttons] };
    },

    async action(gladys, { actionKey, params, service }) {
      logger.info(`onWidgetAction <- ${GARAGE_DOORS_WIDGET}.${actionKey}`);
      if (!/^door_\d$/.test(actionKey) || !Object.values(DOOR_COMMANDS).includes(params.command)) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      const door = await service.command(params.device, params.command);
      return params.command === DOOR_COMMANDS.OPEN
        ? text(
            `Opening ${door.name}`,
            `Ouverture de ${door.name}`,
            `${door.name} öffnet`,
            `Abriendo ${door.name}`,
          )
        : text(
            `Closing ${door.name}`,
            `Fermeture de ${door.name}`,
            `${door.name} schließt`,
            `Cerrando ${door.name}`,
          );
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
