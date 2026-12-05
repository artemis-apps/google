/**
 * Every text of the Google bridge's web client, in English (the source). Shared texts (`common`,
 * the design system's) come from `@ismou-workspace/translations`.
 */
export const en = {
  layout: {
    appName: 'Google',
    navigation: 'Google',
    connection: 'Google account',
    settings: 'Settings',
    backHome: 'Back to the Google account',
  },
  connection: {
    title: 'Google account',
    description:
      'Link your Google account: your Google contacts, calendars and files show in Contacts, Calendar and Drive, read at Google, never copied.',
    loadFailed: 'Unable to read your link to Google',
    notConfigured: {
      title: 'Not set up yet',
      description:
        'This bridge has no Google client yet: an administrator gives it one, in its settings.',
    },
    notLinked: {
      title: 'No Google account linked',
      description:
        'Google asks you to allow Ismou to read and change your contacts, calendars and files.',
      link: 'Link a Google account',
    },
    linked: {
      title: 'Google account linked',
      description: (email: string, since: string) => `${email}, since ${since}.`,
      where:
        'Your Google contacts show in Contacts, your Google calendars in Calendar, your Google Drive in Drive. Changes you make there are saved at Google.',
      unlink: 'Unlink',
      unlinkFailed: 'Unable to unlink',
      missing: {
        title: 'Link your Google account again',
        description: (services: string) =>
          `Your link to Google doesn’t reach everything the bridge brings: ${services} won’t show what you have at Google until you link again, and Google asks you to allow it.`,
        link: 'Link again',
      },
      services: {
        contacts: 'Contacts',
        calendar: 'Calendar',
        drive: 'Drive',
      },
    },
  },
  settings: {
    title: 'Settings',
    description: 'How this bridge reaches Google, for everyone on the platform.',
    loadFailed: 'Unable to read the settings',
    restricted: {
      title: 'For administrators',
      description:
        'Only an administrator of the platform’s applications can change these settings.',
    },
    client: {
      title: 'Client at Google',
      description:
        'The OAuth client of this bridge, created in the Google Cloud console as a "Web application". Without one, nobody can link a Google account.',
      configured: 'Set',
      notConfigured: 'Not set',
      redirectUri: 'Redirect URI',
      redirectUriHint: 'Register it among the authorized redirect URIs of the client at Google.',
      clientId: 'Client ID',
      clientIdHint: 'Changing it ends every link to Google: everyone links their account again.',
      clientSecret: 'Client secret',
      clientSecretHint: 'Kept on the server: it is never shown again.',
      clientSecretKept: 'The saved secret ends as shown. Leave the field empty to keep it.',
      save: 'Save',
      saved: 'The client at Google is saved',
      saveFailed: 'Unable to save the client',
    },
    removal: {
      sectionTitle: 'Remove the client',
      sectionDescription:
        'Every link to Google ends, and nobody can link one until a client is set again.',
      open: 'Remove the client',
      title: 'Remove the client at Google?',
      description:
        'Every account’s link to Google ends: their Google contacts, calendars and files no longer show.',
      failed: 'Unable to remove the client',
      confirm: 'Remove',
    },
  },
};

export type GoogleMessages = typeof en;
