/**
 * The one switch for corrected-address suggestions.
 *
 * It is a runtime Worker variable, not a `NEXT_PUBLIC_*` build-time value: the
 * checkout learns it from `/api/shippo/config` so a deployment can turn the feature
 * off without rebuilding the client, and the suggestions route reads the same
 * variable to refuse direct calls while it is off.
 */
export const ADDRESS_SUGGESTIONS_ENABLED_ENV = 'ADDRESS_SUGGESTIONS_ENABLED';

export function addressSuggestionsEnabled(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return (env[ADDRESS_SUGGESTIONS_ENABLED_ENV] ?? '').trim().toLowerCase() === 'true';
}
