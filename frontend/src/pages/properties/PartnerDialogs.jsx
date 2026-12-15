import { Button, FieldError, Form, Input, Label, Modal, SearchField, Tabs, TextField } from '@heroui/react'
import { Check, HandCoins, Save, UserPlus } from 'lucide-react'
import { useMemo, useState } from 'react'
import MoneyField from '../../components/MoneyField'
import { LoadingState, PendingButton, PersonAvatar } from '../../components/ui'
import { api } from '../../lib/api'
import { formatMoney, todayISO } from '../../lib/format'
import { useApiMutation, usePeople } from '../../lib/queries'
import { toast } from '../../lib/toast'

/** Modal shell shared by the dialogs below. Content is unmounted when closed, so forms start fresh. */
function FormModal({ isOpen, onOpenChange, title, children }) {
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

function FormFooter({ onCancel, isPending, icon, label }) {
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

/* ------------------------------------------------------------------ */
/* Add partner: pick someone from People, or quickly add a new person. */
/* ------------------------------------------------------------------ */

export function AddPartnerModal({ property, isOpen, onOpenChange }) {
  return (
    <FormModal isOpen={isOpen} onOpenChange={onOpenChange} title="Add partner">
      <AddPartnerForm property={property} onDone={() => onOpenChange(false)} />
    </FormModal>
  )
}

function AddPartnerForm({ property, onDone }) {
  const { data: people, isPending: loadingPeople } = usePeople()
  const [mode, setMode] = useState('existing')
  const [search, setSearch] = useState('')
  const [personId, setPersonId] = useState(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [share, setShare] = useState(property.totals.unassigned_amount || null)
  const [pickError, setPickError] = useState('')

  const takenIds = useMemo(() => new Set(property.partners.map((p) => p.person_id)), [property.partners])

  const choices = useMemo(() => {
    const query = search.trim().toLowerCase()
    return (people ?? []).filter(
      (person) =>
        !takenIds.has(person.id) &&
        (!query ||
          person.name.toLowerCase().includes(query) ||
          person.phone?.includes(query) ||
          person.cnic?.replaceAll('-', '').includes(query.replaceAll('-', ''))),
    )
  }, [people, search, takenIds])

  const add = useApiMutation(async () => {
    let id = personId
    if (mode === 'new') {
      const created = await api('/people', { method: 'POST', body: { name: name.trim(), phone: phone.trim() || null } })
      id = created.data.id
    }
    return api(`/properties/${property.id}/partners`, { method: 'POST', body: { person_id: id, share_amount: share ?? 0 } })
  })

  function handleSubmit(event) {
    event.preventDefault()
    if (mode === 'existing' && !personId) {
      setPickError('Choose a person from the list, or add a new person.')
      return
    }
    add.mutate(undefined, {
      onSuccess: ({ data }) => {
        toast.success(`${data.person.name} added as partner`)
        onDone()
      },
      onError: (err) => {
        if (err.errors?.person_id) setPickError(err.errors.person_id[0])
        else if (!Object.keys(err.errors ?? {}).length) toast.danger(err.message)
      },
    })
  }

  const unassigned = property.totals.unassigned_amount

  return (
    <Form onSubmit={handleSubmit} validationErrors={add.error?.errors} className="contents">
      <Modal.Body className="flex flex-col gap-5">
        <Tabs selectedKey={mode} onSelectionChange={(key) => { setMode(key); setPickError('') }}>
          <Tabs.ListContainer>
            {/* Two equal halves that always fit: on the narrowest phones a label goes onto two
                lines instead of being pushed out of sight. */}
            <Tabs.List aria-label="Who is the partner?" className="grid w-full grid-cols-2">
              <Tabs.Tab id="existing" className="h-auto min-h-10 px-2 py-1 leading-snug">
                Choose person
                <Tabs.Indicator />
              </Tabs.Tab>
              <Tabs.Tab id="new" className="h-auto min-h-10 px-2 py-1 leading-snug">
                New person
                <Tabs.Indicator />
              </Tabs.Tab>
            </Tabs.List>
          </Tabs.ListContainer>

          <Tabs.Panel id="existing" className="pt-4">
            {loadingPeople ? (
              <LoadingState label="Loading people…" />
            ) : (
              <div className="flex flex-col gap-3">
                <SearchField aria-label="Search people" value={search} onChange={setSearch}>
                  <SearchField.Group>
                    <SearchField.SearchIcon />
                    <SearchField.Input placeholder="Name, phone or CNIC" />
                    <SearchField.ClearButton />
                  </SearchField.Group>
                </SearchField>

                <div className="max-h-72 overflow-y-auto rounded-2xl border-2 border-border" role="listbox" aria-label="People">
                  {choices.length === 0 ? (
                    <p className="p-5 text-center text-sm text-muted">
                      {people?.length ? 'No one found. Use “New person” to add them.' : 'No people yet. Use “New person” to add one.'}
                    </p>
                  ) : (
                    choices.map((person) => {
                      const selected = person.id === personId
                      return (
                        <button
                          key={person.id}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            setPersonId(person.id)
                            setPickError('')
                          }}
                          className={`flex min-h-14 w-full items-center gap-3 border-b border-separator px-3 py-2.5 text-left last:border-b-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-focus focus-visible:ring-inset ${
                            selected ? 'bg-accent-soft' : 'hover:bg-default/50'
                          }`}
                        >
                          <PersonAvatar person={person} size="sm" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">{person.name}</span>
                            <span className="block truncate text-xs text-muted">
                              {[person.phone, person.cnic].filter(Boolean).join(' · ') || 'No phone or CNIC'}
                            </span>
                          </span>
                          {selected && <Check className="size-5 shrink-0 text-accent" aria-hidden="true" />}
                        </button>
                      )
                    })
                  )}
                </div>
                {pickError && <p className="text-xs font-medium text-danger">{pickError}</p>}
              </div>
            )}
          </Tabs.Panel>

          <Tabs.Panel id="new" className="flex flex-col gap-4 pt-4">
            <TextField name="name" value={name} onChange={setName} isRequired={mode === 'new'}>
              <Label>Name</Label>
              <Input placeholder="Full name" />
              <FieldError />
            </TextField>
            <TextField name="phone" type="tel" value={phone} onChange={setPhone}>
              <Label>Phone</Label>
              <Input placeholder="0300-1234567 (optional)" />
              <FieldError />
            </TextField>
            <p className="text-xs text-muted">Photo and CNIC can be added later from the People page.</p>
          </Tabs.Panel>
        </Tabs>

        <div className="flex flex-col gap-2">
          <MoneyField label="Total amount this person has to pay" name="share_amount" value={share} onChange={setShare} isRequired />
          {unassigned > 0 && share !== unassigned && (
            <button type="button" className="min-h-10 self-start rounded text-xs font-medium text-link underline underline-offset-4 outline-none hover:text-foreground focus-visible:status-focused" onClick={() => setShare(unassigned)}>
              Use the unassigned {formatMoney(unassigned)}
            </button>
          )}
        </div>
      </Modal.Body>

      <FormFooter onCancel={onDone} isPending={add.isPending} icon={<UserPlus className="size-4" aria-hidden="true" />} label="Add partner" />
    </Form>
  )
}

/* ---------------------------- */
/* Change how much a partner has to pay. */
/* ---------------------------- */

export function ShareModal({ partner, isOpen, onOpenChange }) {
  return (
    <FormModal isOpen={isOpen} onOpenChange={onOpenChange} title="Change amount">
      {partner && <ShareForm partner={partner} onDone={() => onOpenChange(false)} />}
    </FormModal>
  )
}

function ShareForm({ partner, onDone }) {
  const [share, setShare] = useState(partner.share_amount)
  const save = useApiMutation((body) => api(`/partners/${partner.id}`, { method: 'PUT', body }))

  function handleSubmit(event) {
    event.preventDefault()
    save.mutate(
      { share_amount: share ?? 0 },
      {
        onSuccess: () => {
          toast.success('Amount updated')
          onDone()
        },
        onError: (err) => !Object.keys(err.errors ?? {}).length && toast.danger(err.message),
      },
    )
  }

  return (
    <Form onSubmit={handleSubmit} validationErrors={save.error?.errors} className="contents">
      <Modal.Body className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <PersonAvatar person={partner.person} />
          <div>
            <p className="text-base font-semibold">{partner.person.name}</p>
            <p className="text-sm text-muted">Paid so far: {formatMoney(partner.paid_amount)}</p>
          </div>
        </div>
        <MoneyField label="Total amount this person has to pay" name="share_amount" value={share} onChange={setShare} isRequired autoFocus />
      </Modal.Body>
      <FormFooter onCancel={onDone} isPending={save.isPending} icon={<Save className="size-4" aria-hidden="true" />} label="Save amount" />
    </Form>
  )
}

/* ---------------------------- */
/* Record money a partner paid.  */
/* ---------------------------- */

export function PaymentModal({ partner, isOpen, onOpenChange }) {
  return (
    <FormModal isOpen={isOpen} onOpenChange={onOpenChange} title="Add payment">
      {partner && <PaymentForm partner={partner} onDone={() => onOpenChange(false)} />}
    </FormModal>
  )
}

function PaymentForm({ partner, onDone }) {
  const [amount, setAmount] = useState(partner.remaining_amount || null)
  const [paidOn, setPaidOn] = useState(todayISO())
  const [note, setNote] = useState('')
  const save = useApiMutation((body) => api(`/partners/${partner.id}/payments`, { method: 'POST', body }))

  function handleSubmit(event) {
    event.preventDefault()
    save.mutate(
      { amount, paid_on: paidOn, note: note.trim() || null },
      {
        onSuccess: () => {
          toast.success(`${formatMoney(amount)} added for ${partner.person.name}`)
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
          <PersonAvatar person={partner.person} />
          <div className="min-w-0 text-sm">
            <p className="truncate text-base font-semibold">{partner.person.name}</p>
            <p className="text-muted">
              To pay {formatMoney(partner.share_amount)} · Paid {formatMoney(partner.paid_amount)}
            </p>
            <p className={`font-medium ${partner.remaining_amount > 0 ? 'text-warning' : 'text-success'}`}>
              {partner.remaining_amount > 0 ? `Left to pay: ${formatMoney(partner.remaining_amount)}` : 'Fully paid'}
            </p>
          </div>
        </div>

        <MoneyField label="Amount paid" name="amount" value={amount} onChange={setAmount} isRequired autoFocus />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField name="paid_on" type="date" value={paidOn} onChange={setPaidOn} isRequired>
            <Label>Date</Label>
            <Input />
            <FieldError />
          </TextField>
          <TextField name="note" value={note} onChange={setNote}>
            <Label>Note</Label>
            <Input placeholder="e.g. Cash, Bank transfer" />
            <FieldError />
          </TextField>
        </div>
      </Modal.Body>
      <FormFooter onCancel={onDone} isPending={save.isPending} icon={<HandCoins className="size-4" aria-hidden="true" />} label="Add payment" />
    </Form>
  )
}
