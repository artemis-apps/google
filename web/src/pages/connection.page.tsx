import { GOOGLE_API_PATHS } from '@ismou-workspace/google-contracts';
import { useLocale } from '@ismou-workspace/translations/react';
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  ErrorAlert,
  PageHeader,
  SettingsSection,
  Skeleton,
  Stack,
  Text,
} from '@ismou-workspace/ui';
import { appPath } from '@ismou-workspace/web-kit';
import { WarningIcon } from '@phosphor-icons/react';
import { useConnection, useDisconnect } from '../features/use-connection';
import { useMessages } from '../translations';

/**
 * The signed-in account's link to Google: once linked, its Google contacts and calendars show in
 * Contacts and Calendar, read where they live.
 */
export function ConnectionPage() {
  const messages = useMessages();
  const t = messages.connection;
  const locale = useLocale();
  const connection = useConnection();
  const disconnect = useDisconnect();

  function renderBody() {
    if (connection.isError) return <ErrorAlert title={t.loadFailed} error={connection.error} />;
    if (!connection.data) return <Skeleton className="h-24 w-full rounded-lg" />;
    const { configured, googleEmail, connectedAt } = connection.data;
    if (!configured) {
      return (
        <Alert variant="warning">
          <WarningIcon />
          <AlertTitle>{t.notConfigured.title}</AlertTitle>
          <AlertDescription>{t.notConfigured.description}</AlertDescription>
        </Alert>
      );
    }
    if (!googleEmail || !connectedAt) {
      return (
        <SettingsSection title={t.notLinked.title} description={t.notLinked.description}>
          <Button asChild className="self-start">
            <a href={appPath(GOOGLE_API_PATHS.connect)}>{t.notLinked.link}</a>
          </Button>
        </SettingsSection>
      );
    }
    const since = new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(
      new Date(connectedAt),
    );
    return (
      <SettingsSection
        title={t.linked.title}
        description={t.linked.description(googleEmail, since)}
      >
        <Text muted>{t.linked.where}</Text>
        <ErrorAlert title={t.linked.unlinkFailed} error={disconnect.error} />
        <Button
          variant="outline"
          className="self-start"
          loading={disconnect.isPending}
          onClick={() => disconnect.mutate()}
        >
          {t.linked.unlink}
        </Button>
      </SettingsSection>
    );
  }

  return (
    <Stack gap="xl" className="max-w-3xl">
      <PageHeader title={t.title} description={t.description} />
      {renderBody()}
    </Stack>
  );
}
