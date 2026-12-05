import { and, eq, lte } from 'drizzle-orm';
import type { GoogleDatabase } from '../../database/google-database';
import { googleConnections } from './google-connection.entity';
import { googleLinkAttempts } from './google-link-attempt.entity';

/** A Google account linked to a platform account. */
export interface GoogleConnectionRecord {
  accountId: string;
  googleEmail: string;
  refreshToken: string;
  accessToken: string;
  accessTokenExpiresAt: Date;
  connectedAt: Date;
  /** What Google granted the link (space-separated scopes). */
  scope: string;
}

/** A link to Google under way. */
export interface GoogleLinkAttempt {
  state: string;
  codeVerifier: string;
  accountId: string;
  expiresAt: Date;
}

export function createGoogleConnectionRepository(database: GoogleDatabase) {
  return {
    find(accountId: string): GoogleConnectionRecord | undefined {
      return database
        .select()
        .from(googleConnections)
        .where(eq(googleConnections.accountId, accountId))
        .get();
    },

    /** Links (or links again) the account's Google account. */
    replace(connection: GoogleConnectionRecord) {
      const { accountId, ...values } = connection;
      database
        .insert(googleConnections)
        .values(connection)
        .onConflictDoUpdate({ target: googleConnections.accountId, set: values })
        .run();
    },

    /**
     * Keeps the access token refreshed (and the refresh token, when Google rotates it, and the
     * scope, when Google tells it): only while the link is still the one refreshed from
     * `refreshedFrom` (not linked again since).
     */
    updateTokens(
      accountId: string,
      refreshedFrom: string,
      tokens: Pick<
        GoogleConnectionRecord,
        'accessToken' | 'accessTokenExpiresAt' | 'refreshToken'
      > &
        Partial<Pick<GoogleConnectionRecord, 'scope'>>,
    ) {
      database
        .update(googleConnections)
        .set(tokens)
        .where(
          and(
            eq(googleConnections.accountId, accountId),
            eq(googleConnections.refreshToken, refreshedFrom),
          ),
        )
        .run();
    },

    /** Drops the link made with `refreshToken`, unless the account linked again since. */
    deleteByRefreshToken(accountId: string, refreshToken: string) {
      database
        .delete(googleConnections)
        .where(
          and(
            eq(googleConnections.accountId, accountId),
            eq(googleConnections.refreshToken, refreshToken),
          ),
        )
        .run();
    },

    delete(accountId: string) {
      database.delete(googleConnections).where(eq(googleConnections.accountId, accountId)).run();
    },

    /** Every link and pending link: they belong to a client the bridge no longer uses. */
    deleteAll() {
      database.delete(googleConnections).run();
      database.delete(googleLinkAttempts).run();
    },

    createAttempt(attempt: GoogleLinkAttempt) {
      database
        .delete(googleLinkAttempts)
        .where(lte(googleLinkAttempts.expiresAt, new Date()))
        .run();
      database.insert(googleLinkAttempts).values(attempt).run();
    },

    /** Deletes and returns the attempt: an attempt is usable once. */
    consumeAttempt(state: string): GoogleLinkAttempt | undefined {
      return database
        .delete(googleLinkAttempts)
        .where(eq(googleLinkAttempts.state, state))
        .returning()
        .get();
    },
  };
}

export type GoogleConnectionRepository = ReturnType<typeof createGoogleConnectionRepository>;
