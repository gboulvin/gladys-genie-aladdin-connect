// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST stay consistent with the manifest defaults.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  api_url: 'https://api.aladdinconnect.net/api/v1',
  // Seconds between two reads of the cloud. Gladys polls at most once a minute.
  poll_frequency: 60,
};

/**
 * Merge the user config with the defaults and force the types.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    api_url: String(raw.api_url || DEFAULT_CONFIG.api_url),
    email: String(raw.email ?? '').trim(),
    password: String(raw.password ?? ''),
    poll_frequency: Number.isFinite(poll) && poll >= 60 ? poll : DEFAULT_CONFIG.poll_frequency,
  };
}
