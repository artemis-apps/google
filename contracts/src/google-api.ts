import { z } from 'zod';

/* Contract between the Google bridge's web client and its API. */

/** Route patterns of the Google bridge's API. */
export const GOOGLE_API_PATHS = {
  /** GET → `GoogleConnection`; DELETE → 204: forgets the account's Google account (`account:read`). */
  connection: '/api/google/connection',
  /** GET: sends the browser to Google, to link the signed-in account's Google account. */
  connect: '/api/google/connect',
  /** GET: Google's redirect URI. */
  callback: '/api/google/callback',
  /**
   * GET → `GoogleClientSettings`; PUT `GoogleClientInput` → `GoogleClientSettings`; DELETE → 204:
   * the bridge's OAuth client at Google, for administrators of the platform's apps only.
   */
  client: '/api/google/client',
} as const;

/**
 * The bridge's OAuth client at Google, as administrators see it: the secret stays on the server,
 * only its last characters come back.
 */
export const GoogleClientSettingsSchema = z.object({
  configured: z.boolean(),
  clientId: z.string().nullable(),
  /** The last characters of the secret, to recognize it. */
  clientSecretHint: z.string().nullable(),
  /** What to register at Google as the client's redirect URI. */
  redirectUri: z.url(),
  updatedAt: z.iso.datetime().nullable(),
});

export type GoogleClientSettings = z.infer<typeof GoogleClientSettingsSchema>;

/** A Google Cloud OAuth client ID ("Web application"). */
const GoogleClientIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .regex(/^[A-Za-z0-9._-]+$/, 'Expected a Google OAuth client ID');

/** The client to use; without a secret, the one already saved is kept (only the ID changes). */
export const GoogleClientInputSchema = z.object({
  clientId: GoogleClientIdSchema,
  clientSecret: z.string().trim().min(1).max(200).optional(),
});

export type GoogleClientInput = z.infer<typeof GoogleClientInputSchema>;

/** What the bridge brings from Google, each by a scope of its own the account grants. */
export const GOOGLE_SERVICES = ['contacts', 'calendar', 'drive'] as const;
export const GoogleServiceSchema = z.enum(GOOGLE_SERVICES);
export type GoogleService = z.infer<typeof GoogleServiceSchema>;

/** Whether the signed-in account linked its Google account to the bridge. */
export const GoogleConnectionSchema = z.object({
  /** The bridge has Google client credentials: without them, nothing can be linked. */
  configured: z.boolean(),
  /** The Google account linked, if any. */
  googleEmail: z.email().nullable(),
  connectedAt: z.iso.datetime().nullable(),
  /**
   * What the link doesn't let the bridge reach (the bridge asks for more since, or the account
   * left some out at Google): linking again asks for it. Empty without a link.
   */
  missingServices: z.array(GoogleServiceSchema),
});

export type GoogleConnection = z.infer<typeof GoogleConnectionSchema>;
