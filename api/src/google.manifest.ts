import { calendarType, eventType } from '@ismou-workspace/calendar-contracts';
import { contactType } from '@ismou-workspace/contacts-contracts';
import type { AppManifestDeclaration } from '@ismou-workspace/contracts';

export const googleManifest: AppManifestDeclaration = {
  id: 'google',
  name: 'Google',
  description:
    'Your Google contacts and calendars in Contacts and Calendar, read where they live, never copied.',
  // Signing in needs the account; the rest is what the bridge provides, read and changed at
  // Google. It never shares: no `share` permission.
  permissions: [
    'account:read',
    'contacts.contact:read',
    'contacts.contact:write',
    'calendar.calendar:read',
    'calendar.calendar:write',
    'calendar.event:read',
    'calendar.event:write',
  ],
  types: [contactType, calendarType, eventType],
};
