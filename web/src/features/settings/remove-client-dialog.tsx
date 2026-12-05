import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  ErrorAlert,
} from '@ismou-workspace/ui';
import { useMessages } from '../../translations';
import { useRemoveGoogleClient } from './use-google-client';

export interface RemoveClientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Removes the client at Google: every link to Google ends with it. */
export function RemoveClientDialog({ open, onOpenChange }: RemoveClientDialogProps) {
  const messages = useMessages();
  const t = messages.settings.removal;
  const remove = useRemoveGoogleClient();

  function handleOpenChange(next: boolean) {
    remove.reset();
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.title}</DialogTitle>
          <DialogDescription>{t.description}</DialogDescription>
        </DialogHeader>
        <ErrorAlert title={t.failed} error={remove.error} />
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{messages.common.cancel}</Button>
          </DialogClose>
          <Button
            variant="destructive"
            loading={remove.isPending}
            onClick={() => remove.mutate(undefined, { onSuccess: () => handleOpenChange(false) })}
          >
            {t.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
