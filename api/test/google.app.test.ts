import {
  APP_PROTOCOL_PATHS,
  type AppManifest,
  SECURITY_EVENT_CONTENT_TYPE,
  SECURITY_EVENTS,
} from '@ismou-workspace/contracts';
import { GOOGLE_API_PATHS, type GoogleConnection } from '@ismou-workspace/google-contracts';
import { describe, expect, it } from 'vitest';
import { SCOPE_BEFORE_DRIVE } from '../src/modules/connections/google-scopes';
import { ADA, createGoogleTestApp, GRACE } from './support/google-test-app';

const STANDARD_OPERATIONS = ['list', 'read', 'create', 'update', 'delete'];

describe('the Google bridge', () => {
  it('declares the types it provides, every standard operation of them, and never shares', async () => {
    const { app } = createGoogleTestApp();
    const manifest = (await (await app.request(APP_PROTOCOL_PATHS.manifest)).json()) as AppManifest;

    expect(manifest.id).toBe('google');
    expect(manifest.types.map(({ id }) => id)).toEqual([
      'contacts.contact',
      'calendar.calendar',
      'calendar.event',
      'drive.item',
    ]);
    expect(manifest.provides).toEqual({
      'contacts.contact': { operations: STANDARD_OPERATIONS },
      'calendar.calendar': { operations: STANDARD_OPERATIONS },
      'calendar.event': { operations: STANDARD_OPERATIONS },
      'drive.item': {
        operations: [
          ...STANDARD_OPERATIONS,
          'content',
          'thumbnail',
          'ancestors',
          'trash',
          'restore',
          'replace-content',
          'copy',
        ],
      },
    });
    expect(manifest.permissions).toEqual([
      'account:read',
      'contacts.contact:read',
      'contacts.contact:write',
      'calendar.calendar:read',
      'calendar.calendar:write',
      'calendar.event:read',
      'calendar.event:write',
      'drive.item:read',
      'drive.item:write',
    ]);
  });

  it("forgets a deleted account's Google account, and lets Google forget the bridge", async () => {
    const test = createGoogleTestApp();

    const response = await test.app.request(APP_PROTOCOL_PATHS.events, {
      method: 'POST',
      headers: { 'content-type': SECURITY_EVENT_CONTENT_TYPE },
      body: await test.core.securityEvent(SECURITY_EVENTS.accountDeleted, ADA),
    });

    expect(response.status).toBe(202);
    expect(test.connections.find(ADA)).toBeUndefined();
    expect(test.google.revoked).toEqual(['refresh']);
  });
});

describe('linking a Google account', () => {
  it('tells the signed-in account whether it linked one', async () => {
    const test = createGoogleTestApp();
    const status = async (accountId: string) =>
      (await (
        await test.app.request(GOOGLE_API_PATHS.connection, {
          headers: { cookie: test.signedIn(accountId) },
        })
      ).json()) as GoogleConnection;

    expect(await status(ADA)).toEqual({
      configured: true,
      googleEmail: 'ada@gmail.com',
      connectedAt: new Date(0).toISOString(),
      missingServices: [],
    });
    expect(await status(GRACE)).toEqual({
      configured: true,
      googleEmail: null,
      connectedAt: null,
      missingServices: [],
    });
  });

  it('tells what a link made before the bridge reached Google Drive misses', async () => {
    const test = createGoogleTestApp();
    const link = test.connections.find(ADA);
    if (link) test.connections.replace({ ...link, scope: SCOPE_BEFORE_DRIVE });

    const response = await test.app.request(GOOGLE_API_PATHS.connection, {
      headers: { cookie: test.signedIn(ADA) },
    });

    expect(((await response.json()) as GoogleConnection).missingServices).toEqual(['drive']);
  });

  it('cannot link anything without a Google client', async () => {
    const test = createGoogleTestApp({ configured: false });
    const response = await test.app.request(GOOGLE_API_PATHS.connect, {
      headers: { cookie: test.signedIn(GRACE) },
    });
    expect(response.status).toBe(409);
  });

  it("says Google can't be reached when linking from behind an unused proxy", async () => {
    const test = createGoogleTestApp();
    test.google.becomeUnreachable();

    const response = await test.app.request(GOOGLE_API_PATHS.connect, {
      headers: { cookie: test.signedIn(GRACE) },
    });

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({
      error: {
        message:
          "Google can't be reached: Connect Timeout Error (attempted address: accounts.google.com:443, timeout: 10000ms).",
      },
    });
  });
});
