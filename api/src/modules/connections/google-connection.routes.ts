import type { RequirePermissions } from '@ismou-workspace/app-server';
import { appEndpoint } from '@ismou-workspace/contracts';
import { GOOGLE_API_PATHS, type GoogleConnection } from '@ismou-workspace/google-contracts';
import { createHttpOnlyCookie } from '@ismou-workspace/server-kit';
import { Hono } from 'hono';
import { GOOGLE_LINK_TTL_MS, type GoogleConnectionService } from './google-connection.service';

export interface GoogleConnectionRoutesOptions {
  /** The bridge's public URL: Google's redirect lands there. */
  appUrl: string;
  connectionService: GoogleConnectionService;
  requirePermissions: RequirePermissions;
}

/**
 * Linking the signed-in account's Google account: the browser goes to Google, and comes back
 * to the callback, in the browser that started (the state's cookie) and for the same account.
 */
export function createGoogleConnectionRoutes({
  appUrl,
  connectionService,
  requirePermissions,
}: GoogleConnectionRoutesOptions) {
  const linkCookie = createHttpOnlyCookie({
    owner: 'google',
    purpose: 'link',
    secure: new URL(appUrl).protocol === 'https:',
    ttlMs: GOOGLE_LINK_TTL_MS,
  });
  const signedIn = requirePermissions('account:read');

  return new Hono()
    .get(GOOGLE_API_PATHS.connection, signedIn, (context) => {
      context.header('Cache-Control', 'no-store');
      const status = connectionService.status(context.get('current').account.id);
      return context.json(status satisfies GoogleConnection);
    })
    .delete(GOOGLE_API_PATHS.connection, signedIn, async (context) => {
      await connectionService.disconnect(context.get('current').account.id);
      return context.body(null, 204);
    })
    .get(GOOGLE_API_PATHS.connect, signedIn, async (context) => {
      const { url, state } = await connectionService.startLink(context.get('current').account.id);
      linkCookie.write(context, state);
      return context.redirect(url);
    })
    .get(GOOGLE_API_PATHS.callback, signedIn, async (context) => {
      const state = linkCookie.read(context);
      linkCookie.clear(context);
      // The redirect URI is the public one, whatever proxy sits in front.
      const { search } = new URL(context.req.url);
      const callbackUrl = new URL(appEndpoint(appUrl, `${GOOGLE_API_PATHS.callback}${search}`));
      await connectionService.finishLink(context.get('current').account.id, state, callbackUrl);
      return context.redirect(`${appUrl}/`);
    });
}
