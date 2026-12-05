import type { GoogleClientSettings } from '@ismou-workspace/google-contracts';
import { Button, ErrorAlert, FormField, Inline, Input, Stack, toast } from '@ismou-workspace/ui';
import { type FormEvent, useState } from 'react';
import { useMessages } from '../../translations';
import { useSaveGoogleClient } from './use-google-client';

export interface GoogleClientFormProps {
  settings: GoogleClientSettings;
}

/**
 * The client ID and secret to save. The saved secret never comes back: its field stays empty,
 * showing its last characters, and saving it empty keeps it.
 */
export function GoogleClientForm({ settings }: GoogleClientFormProps) {
  const t = useMessages().settings.client;
  const save = useSaveGoogleClient();
  const [clientId, setClientId] = useState(settings.clientId ?? '');
  const [clientSecret, setClientSecret] = useState('');
  const secretRequired = !settings.configured;

  function submit(event: FormEvent) {
    event.preventDefault();
    save.mutate(
      { clientId: clientId.trim(), clientSecret: clientSecret.trim() || undefined },
      {
        onSuccess: () => {
          setClientSecret('');
          toast.success(t.saved);
        },
      },
    );
  }

  const unchanged = clientId.trim() === (settings.clientId ?? '') && clientSecret.trim() === '';

  return (
    <form onSubmit={submit} className="contents">
      <Stack gap="md">
        <FormField label={t.clientId} htmlFor="google-client-id" hint={t.clientIdHint}>
          <Input
            id="google-client-id"
            autoComplete="off"
            spellCheck={false}
            value={clientId}
            onChange={(event) => setClientId(event.target.value)}
          />
        </FormField>
        <FormField
          label={t.clientSecret}
          htmlFor="google-client-secret"
          hint={settings.clientSecretHint ? t.clientSecretKept : t.clientSecretHint}
        >
          <Input
            id="google-client-secret"
            type="password"
            autoComplete="new-password"
            spellCheck={false}
            placeholder={
              settings.clientSecretHint ? `••••••••${settings.clientSecretHint}` : undefined
            }
            value={clientSecret}
            onChange={(event) => setClientSecret(event.target.value)}
          />
        </FormField>
        <ErrorAlert title={t.saveFailed} error={save.error} />
        <Inline justify="end">
          <Button
            type="submit"
            loading={save.isPending}
            disabled={
              clientId.trim() === '' || (secretRequired && clientSecret.trim() === '') || unchanged
            }
          >
            {t.save}
          </Button>
        </Inline>
      </Stack>
    </form>
  );
}
