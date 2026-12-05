import type { Platform } from '@ismou-workspace/app-server';
import {
  GOOGLE_API_PATHS,
  GoogleClientInputSchema,
  type GoogleClientSettings,
} from '@ismou-workspace/google-contracts';
import { validate } from '@ismou-workspace/server-kit';
import { Hono } from 'hono';
import type { GoogleClientService } from './google-client.service';

export interface GoogleClientRoutesOptions {
  clientService: GoogleClientService;
  /** Administrators of the platform's apps only. */
  requireAdministrator: Platform['requireAdministrator'];
}

/** The bridge's OAuth client at Google: what administrators see and set of it. */
export function createGoogleClientRoutes({
  clientService,
  requireAdministrator,
}: GoogleClientRoutesOptions) {
  return new Hono()
    .get(GOOGLE_API_PATHS.client, requireAdministrator, (context) => {
      context.header('Cache-Control', 'no-store');
      return context.json(clientService.settings() satisfies GoogleClientSettings);
    })
    .put(
      GOOGLE_API_PATHS.client,
      requireAdministrator,
      validate('json', GoogleClientInputSchema),
      (context) => {
        const settings = clientService.update(
          context.req.valid('json'),
          context.get('current').account.id,
        );
        return context.json(settings satisfies GoogleClientSettings);
      },
    )
    .delete(GOOGLE_API_PATHS.client, requireAdministrator, (context) => {
      clientService.clear();
      return context.body(null, 204);
    });
}
