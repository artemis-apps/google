import { eq } from 'drizzle-orm';
import type { GoogleDatabase } from '../../database/google-database';
import { googleClient } from './google-client.entity';

const GOOGLE_CLIENT_ROW = 'google';

/** The bridge's OAuth client at Google, as stored. */
export interface GoogleClientRecord {
  clientId: string;
  clientSecret: string;
  updatedBy: string;
  updatedAt: Date;
}

export function createGoogleClientRepository(database: GoogleDatabase) {
  return {
    find(): GoogleClientRecord | undefined {
      const row = database
        .select()
        .from(googleClient)
        .where(eq(googleClient.id, GOOGLE_CLIENT_ROW))
        .get();
      return (
        row && {
          clientId: row.clientId,
          clientSecret: row.clientSecret,
          updatedBy: row.updatedBy,
          updatedAt: row.updatedAt,
        }
      );
    },

    replace(record: GoogleClientRecord): void {
      const values = { id: GOOGLE_CLIENT_ROW, ...record };
      database
        .insert(googleClient)
        .values(values)
        .onConflictDoUpdate({ target: googleClient.id, set: record })
        .run();
    },

    delete(): void {
      database.delete(googleClient).where(eq(googleClient.id, GOOGLE_CLIENT_ROW)).run();
    },
  };
}

export type GoogleClientRepository = ReturnType<typeof createGoogleClientRepository>;
