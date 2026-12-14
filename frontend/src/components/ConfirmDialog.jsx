import { AlertDialog, Button } from '@heroui/react'
import { PendingButton } from './ui'

/**
 * "Are you sure?" dialog. Use tone="danger" (default) for deleting,
 * tone="accent" for other changes that overwrite data.
 * Without `onConfirm` it only explains something and has an OK button.
 */
export default function ConfirmDialog({
  isOpen,
  onOpenChange,
  title,
  children,
  confirmLabel = 'Delete',
  onConfirm,
  isPending = false,
  tone = 'danger',
}) {
  return (
    <AlertDialog.Backdrop isOpen={isOpen} onOpenChange={onOpenChange}>
      <AlertDialog.Container>
        <AlertDialog.Dialog className="sm:max-w-md">
          <AlertDialog.Header>
            <AlertDialog.Icon status={tone} />
            <AlertDialog.Heading>{title}</AlertDialog.Heading>
          </AlertDialog.Header>
          <AlertDialog.Body>
            <div className="space-y-2 text-base text-foreground">{children}</div>
          </AlertDialog.Body>
          <AlertDialog.Footer className="flex-col-reverse items-stretch *:w-full sm:flex-row sm:items-center sm:*:w-auto">
            <Button slot="close" variant="outline" isDisabled={isPending}>
              {onConfirm ? 'Cancel' : 'OK'}
            </Button>
            {onConfirm && (
              <PendingButton variant={tone === 'danger' ? 'danger' : 'primary'} isPending={isPending} onPress={onConfirm}>
                {confirmLabel}
              </PendingButton>
            )}
          </AlertDialog.Footer>
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  )
}
