import { GOOGLE_API_PATHS, GoogleConnectionSchema } from '@ismou-workspace/google-contracts';
import { fetchJson, fetchNoContent } from '@ismou-workspace/web-kit';

export function fetchConnection(signal?: AbortSignal) {
  return fetchJson(GOOGLE_API_PATHS.connection, GoogleConnectionSchema, { signal });
}

export function disconnect() {
  return fetchNoContent(GOOGLE_API_PATHS.connection, { method: 'DELETE' });
}
