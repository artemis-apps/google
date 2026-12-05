import {
  GOOGLE_API_PATHS,
  type GoogleClientInput,
  GoogleClientSettingsSchema,
} from '@ismou-workspace/google-contracts';
import { fetchJson, fetchNoContent } from '@ismou-workspace/web-kit';

export function fetchClientSettings(signal?: AbortSignal) {
  return fetchJson(GOOGLE_API_PATHS.client, GoogleClientSettingsSchema, { signal });
}

export function saveClient(input: GoogleClientInput) {
  return fetchJson(GOOGLE_API_PATHS.client, GoogleClientSettingsSchema, {
    method: 'PUT',
    body: input,
  });
}

export function removeClient() {
  return fetchNoContent(GOOGLE_API_PATHS.client, { method: 'DELETE' });
}
