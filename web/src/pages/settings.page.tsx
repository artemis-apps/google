import { useAppSession } from '@ismou-workspace/app-react';
import {
  Badge,
  Button,
  CopyableCodeBlock,
  EmptyState,
  ErrorAlert,
  PageHeader,
  SettingsSection,
  Skeleton,
  Stack,
  Text,
} from '@ismou-workspace/ui';
import { LockIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { GoogleClientForm } from '../features/settings/google-client-form';
import { RemoveClientDialog } from '../features/settings/remove-client-dialog';
import { useGoogleClient } from '../features/settings/use-google-client';
import { useMessages } from '../translations';

/** The body of the page, for administrators. */
function ClientSettings() {
  const t = useMessages().settings;
  const client = useGoogleClient();
  const [removing, setRemoving] = useState(false);

  if (client.isError) return <ErrorAlert title={t.loadFailed} error={client.error} />;
  if (!client.data) return <Skeleton className="h-48 w-full rounded-lg" />;
  const settings = client.data;

  return (
    <Stack gap="lg">
      <SettingsSection title={t.client.title} description={t.client.description}>
        <Stack gap="md">
          <Badge variant={settings.configured ? 'tag' : 'subtle'} className="self-start">
            {settings.configured ? t.client.configured : t.client.notConfigured}
          </Badge>
          <Stack gap="sm">
            <Text strong>{t.client.redirectUri}</Text>
            <Text muted>{t.client.redirectUriHint}</Text>
            <CopyableCodeBlock value={settings.redirectUri} />
          </Stack>
          {/* Saved: the fields start again from what the server says. */}
          <GoogleClientForm key={settings.updatedAt ?? 'none'} settings={settings} />
        </Stack>
      </SettingsSection>
      {settings.configured && (
        <SettingsSection
          tone="danger"
          title={t.removal.sectionTitle}
          description={t.removal.sectionDescription}
        >
          <Button variant="outline" className="self-start" onClick={() => setRemoving(true)}>
            {t.removal.open}
          </Button>
          <RemoveClientDialog open={removing} onOpenChange={setRemoving} />
        </SettingsSection>
      )}
    </Stack>
  );
}

/**
 * The bridge's settings: its OAuth client at Google, set by administrators of the platform's
 * apps. Without one, nobody can link a Google account.
 */
export function SettingsPage() {
  const t = useMessages().settings;
  const { administrator } = useAppSession();

  return (
    <Stack gap="xl" className="max-w-3xl">
      <PageHeader title={t.title} description={t.description} />
      {administrator ? (
        <ClientSettings />
      ) : (
        <EmptyState
          variant="plain"
          icon={<LockIcon />}
          title={t.restricted.title}
          description={t.restricted.description}
        />
      )}
    </Stack>
  );
}
