import { resolve } from 'node:path';
import { IN_MEMORY_DATABASE } from '@ismou-workspace/server-kit';
import { describe, expect, it } from 'vitest';
import { openGoogleDatabase } from '../../../src/database/google-database';
import { createGoogleConnectionRepository } from '../../../src/modules/connections/google-connection.repository';
import { createGoogleConnectionService } from '../../../src/modules/connections/google-connection.service';
import type {
  GoogleOAuthClient,
  GoogleTokens,
} from '../../../src/modules/connections/google-oauth.client';

const ADA = '0a7d3c52-6f1e-4b8a-9c2d-1e4f5a6b7c8d';

/** A link whose access token expired: the next use refreshes it. */
function setup(refreshAnswer: () => Promise<GoogleTokens | undefined>) {
  const { database } = openGoogleDatabase({
    databasePath: IN_MEMORY_DATABASE,
    migrationsFolder: resolve(import.meta.dirname, '../../../drizzle'),
  });
  const connections = createGoogleConnectionRepository(database);
  const link = (refreshToken: string) =>
    connections.replace({
      accountId: ADA,
      googleEmail: 'ada@gmail.com',
      refreshToken,
      accessToken: `access-of-${refreshToken}`,
      accessTokenExpiresAt: new Date(0),
      connectedAt: new Date(),
    });
  link('first-link');
  const oauth = { refresh: refreshAnswer } as unknown as GoogleOAuthClient;
  const service = createGoogleConnectionService({ connections, oauth: () => oauth });
  return { connections, link, service };
}

describe('Google links', () => {
  it('keeps a link made while the previous one was being renewed', async () => {
    let finish: (tokens: GoogleTokens | undefined) => void = () => undefined;
    const answer = new Promise<GoogleTokens | undefined>((resolve) => {
      finish = resolve;
    });
    const { connections, link, service } = setup(() => answer);

    const renewal = service.accessToken(ADA);
    // Linked again while the old link's renewal is under way, which Google then refuses.
    link('second-link');
    finish(undefined);
    await renewal;

    expect(connections.find(ADA)?.refreshToken).toBe('second-link');
  });

  it('keeps a new link from the tokens of the old one', async () => {
    let finish: (tokens: GoogleTokens | undefined) => void = () => undefined;
    const answer = new Promise<GoogleTokens | undefined>((resolve) => {
      finish = resolve;
    });
    const { connections, link, service } = setup(() => answer);

    const renewal = service.accessToken(ADA);
    link('second-link');
    finish({
      accessToken: 'renewed-from-first',
      accessTokenExpiresAt: new Date(Date.now() + 3_600_000),
      refreshToken: 'first-link',
    });
    await renewal;

    expect(connections.find(ADA)?.accessToken).toBe('access-of-second-link');
  });
});
