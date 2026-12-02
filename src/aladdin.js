// -----------------------------------------------------------------------------
// Aladdin Connect cloud client.
//
// Genie publishes no documented public API: Home Assistant reaches the service
// through its own cloud partnership. This client therefore speaks a small,
// self-contained REST dialect, isolated in this file so that adapting it to
// the real endpoints (or to an OAuth2 flow) touches nothing else. `fetch` is
// injectable: the tests never touch the network.
//
// The token lives in memory only (the rootfs is read-only) and is never
// logged.
// -----------------------------------------------------------------------------

export const DOOR_STATUS = {
  OPEN: 'open',
  CLOSED: 'closed',
  OPENING: 'opening',
  CLOSING: 'closing',
  UNKNOWN: 'unknown',
};

export const DOOR_COMMANDS = { OPEN: 'open', CLOSE: 'close' };

const REQUEST_TIMEOUT_MS = 10_000;

export class AladdinError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'AladdinError';
    // 'not_configured' | 'auth' | 'network' | 'api'
    this.code = code;
  }
}

/** Map whatever status the cloud reports onto DOOR_STATUS. */
export function normalizeStatus(raw) {
  const value = String(raw ?? '')
    .trim()
    .toLowerCase();
  return Object.values(DOOR_STATUS).includes(value) ? value : DOOR_STATUS.UNKNOWN;
}

export class AladdinClient {
  constructor({ apiUrl, email, password, fetchImpl = globalThis.fetch }) {
    this.apiUrl = String(apiUrl ?? '').replace(/\/+$/, '');
    this.email = email;
    this.password = password;
    this.fetch = fetchImpl;
    this.token = null;
    this.tokenExpiresAt = 0;
  }

  get configured() {
    return Boolean(this.apiUrl && this.email && this.password);
  }

  async request(method, path, body, { auth = true, retried = false } = {}) {
    if (!this.configured) {
      throw new AladdinError('not_configured', 'Email, password or API URL missing');
    }
    const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
    if (auth) {
      headers.Authorization = `Bearer ${await this.getToken()}`;
    }
    let response;
    try {
      response = await this.fetch(`${this.apiUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      throw new AladdinError('network', `Cloud unreachable: ${err.message}`);
    }
    if (response.status === 401 && auth && !retried) {
      // Expired token: log in again once.
      this.token = null;
      return this.request(method, path, body, { auth, retried: true });
    }
    if (response.status === 401 || response.status === 403) {
      throw new AladdinError('auth', `Cloud refused the credentials (HTTP ${response.status})`);
    }
    if (!response.ok) {
      throw new AladdinError('api', `Cloud answered HTTP ${response.status}`);
    }
    const text = await response.text();
    return text ? JSON.parse(text) : {};
  }

  async getToken() {
    if (this.token && Date.now() < this.tokenExpiresAt) {
      return this.token;
    }
    const data = await this.request(
      'POST',
      '/login',
      { email: this.email, password: this.password },
      { auth: false },
    );
    if (!data.access_token) {
      throw new AladdinError('auth', 'Login answered without a token');
    }
    this.token = data.access_token;
    // Renew one minute early.
    this.tokenExpiresAt = Date.now() + Math.max(Number(data.expires_in ?? 3600) - 60, 30) * 1000;
    return this.token;
  }

  /** Every garage door of the account, normalized. */
  async listDoors() {
    const data = await this.request('GET', '/doors');
    return (data.doors ?? []).map((door) => ({
      deviceId: String(door.device_id),
      doorNumber: Number(door.door_number ?? 1),
      name: String(door.name || `Garage door ${door.door_number ?? 1}`),
      status: normalizeStatus(door.status),
      battery: Number.isFinite(Number(door.battery_level)) ? Number(door.battery_level) : null,
      online: door.online !== false,
    }));
  }

  async sendCommand(deviceId, doorNumber, command) {
    await this.request(
      'POST',
      `/doors/${encodeURIComponent(deviceId)}/${encodeURIComponent(doorNumber)}/command`,
      { command },
    );
  }
}
