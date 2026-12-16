import { Button, Modal } from '@heroui/react'
import { PendingButton } from './ui'

/** Dialog with a form inside. Its content is unmounted when closed, so forms start fresh. */
export function FormModal({ isOpen, onOpenChange, title, children }) {
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={onOpenChange}>
      <Modal.Container placement="auto" scroll="inside">
        <Modal.Dialog className="sm:max-w-xl">
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>{title}</Modal.Heading>
          </Modal.Header>
          {children}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  )
}

/** Cancel and Save at the bottom of a FormModal. */
export function FormFooter({ onCancel, isPending, icon, label }) {
  // On a phone the buttons are full width, one above the other, the main one on top.
  return (
    <Modal.Footer className="flex-col-reverse items-stretch *:w-full sm:flex-row sm:items-center sm:*:w-auto">
      <Button variant="outline" onPress={onCancel} isDisabled={isPending}>
        Cancel
      </Button>
      <PendingButton type="submit" isPending={isPending} icon={icon}>
        {label}
      </PendingButton>
    </Modal.Footer>
  )
}
