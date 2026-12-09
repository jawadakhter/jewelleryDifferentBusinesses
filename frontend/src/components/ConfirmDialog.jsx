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
        <AlertDialog.Dialog className="sm:max-w-[420px]">
          <AlertDialog.Header>
            <AlertDialog.Icon status={tone} />
            <AlertDialog.Heading>{title}</AlertDialog.Heading>
          </AlertDialog.Header>
          <AlertDialog.Body>
            <div className="space-y-2 text-sm text-muted">{children}</div>
          </AlertDialog.Body>
          <AlertDialog.Footer>
            <Button slot="close" variant="tertiary" isDisabled={isPending}>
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
