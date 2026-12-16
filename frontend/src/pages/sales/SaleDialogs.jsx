import { FieldError, Form, Input, Label, Modal, TextField } from '@heroui/react'
import { HandCoins, Wallet } from 'lucide-react'
import { useState } from 'react'
import { FormFooter, FormModal } from '../../components/FormModal'
import MoneyField from '../../components/MoneyField'
import { PersonAvatar } from '../../components/ui'
import { api } from '../../lib/api'
import { formatMoney, todayISO } from '../../lib/format'
import { useApiMutation } from '../../lib/queries'
import { toast } from '../../lib/toast'

/* ---------------------------------- */
/* Money the buyer paid for the sale. */
/* ---------------------------------- */

export function ReceiptModal({ sale, isOpen, onOpenChange }) {
  return (
    <FormModal isOpen={isOpen} onOpenChange={onOpenChange} title="Money from the buyer">
      {sale && <ReceiptForm sale={sale} onDone={() => onOpenChange(false)} />}
    </FormModal>
  )
}

function ReceiptForm({ sale, onDone }) {
  const { summary } = sale
  const [amount, setAmount] = useState(summary.to_receive || null)
  const [receivedOn, setReceivedOn] = useState(todayISO())
  const [note, setNote] = useState('')
  const save = useApiMutation((body) => api(`/sales/${sale.id}/receipts`, { method: 'POST', body }))

  function handleSubmit(event) {
    event.preventDefault()
    save.mutate(
      { amount, received_on: receivedOn, note: note.trim() || null },
      {
        onSuccess: () => {
          toast.success(`${formatMoney(amount)} received from ${sale.buyer.name}`)
          onDone()
        },
        onError: (err) => !Object.keys(err.errors ?? {}).length && toast.danger(err.message),
      },
    )
  }

  return (
    <Form onSubmit={handleSubmit} validationErrors={save.error?.errors} className="contents">
      <Modal.Body className="flex flex-col gap-4">
        <div className="rounded-2xl bg-default/60 p-3 text-sm">
          <p className="text-base font-semibold">{sale.buyer.name}</p>
          <p className="text-muted">
            Pays in all {formatMoney(summary.buyer_total)} · Received {formatMoney(summary.received)}
          </p>
          <p className={`font-medium ${summary.to_receive > 0 ? 'text-warning' : 'text-success'}`}>
            {summary.to_receive > 0 ? `Still to pay: ${formatMoney(summary.to_receive)}` : 'Has paid everything'}
          </p>
        </div>

        <MoneyField label="Amount received" name="amount" value={amount} onChange={setAmount} isRequired autoFocus />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField name="received_on" type="date" value={receivedOn} onChange={setReceivedOn} isRequired>
            <Label>Date</Label>
            <Input />
            <FieldError />
          </TextField>
          <TextField name="note" value={note} onChange={setNote}>
            <Label>Note</Label>
            <Input placeholder="e.g. Token money, Pay order" />
            <FieldError />
          </TextField>
        </div>
      </Modal.Body>
      <FormFooter onCancel={onDone} isPending={save.isPending} icon={<Wallet className="size-4" aria-hidden="true" />} label="Save money received" />
    </Form>
  )
}

/* ------------------------------------------------ */
/* Money given back to a partner from the sale.     */
/* ------------------------------------------------ */

export function PayoutModal({ sale, line, isOpen, onOpenChange }) {
  return (
    <FormModal isOpen={isOpen} onOpenChange={onOpenChange} title="Give money back">
      {sale && line && <PayoutForm sale={sale} line={line} onDone={() => onOpenChange(false)} />}
    </FormModal>
  )
}

function PayoutForm({ sale, line, onDone }) {
  const [amount, setAmount] = useState(line.left_to_give || null)
  const [paidOn, setPaidOn] = useState(todayISO())
  const [note, setNote] = useState('')
  const save = useApiMutation((body) => api(`/sales/${sale.id}/payouts`, { method: 'POST', body }))

  function handleSubmit(event) {
    event.preventDefault()
    save.mutate(
      { property_partner_id: line.partner_id, amount, paid_on: paidOn, note: note.trim() || null },
      {
        onSuccess: () => {
          toast.success(`${formatMoney(amount)} given to ${line.person.name}`)
          onDone()
        },
        onError: (err) => !Object.keys(err.errors ?? {}).length && toast.danger(err.message),
      },
    )
  }

  return (
    <Form onSubmit={handleSubmit} validationErrors={save.error?.errors} className="contents">
      <Modal.Body className="flex flex-col gap-4">
        <div className="flex items-center gap-3 rounded-2xl bg-default/60 p-3">
          <PersonAvatar person={line.person} />
          <div className="min-w-0 text-sm">
            <p className="truncate text-base font-semibold">{line.person.name}</p>
            <p className="text-muted">
              Gets back {formatMoney(Math.max(line.gets_back, 0))} · Given {formatMoney(line.given_back)}
            </p>
            <p className={`font-medium ${line.left_to_give > 0 ? 'text-warning' : 'text-success'}`}>
              {line.left_to_give > 0 ? `Still to give: ${formatMoney(line.left_to_give)}` : 'Has got all of it'}
            </p>
          </div>
        </div>

        <MoneyField label="Amount given" name="amount" value={amount} onChange={setAmount} isRequired autoFocus />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField name="paid_on" type="date" value={paidOn} onChange={setPaidOn} isRequired>
            <Label>Date</Label>
            <Input />
            <FieldError />
          </TextField>
          <TextField name="note" value={note} onChange={setNote}>
            <Label>Note</Label>
            <Input placeholder="e.g. Cash, Cheque" />
            <FieldError />
          </TextField>
        </div>
      </Modal.Body>
      <FormFooter onCancel={onDone} isPending={save.isPending} icon={<HandCoins className="size-4" aria-hidden="true" />} label="Save money given" />
    </Form>
  )
}
