import { Alert, Button, Card, Chip, Dropdown, Label, ProgressBar } from '@heroui/react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CalendarDays,
  ChevronDown,
  Divide,
  HandCoins,
  Handshake,
  MapPin,
  Pencil,
  Phone,
  ReceiptText,
  Ruler,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import ConfirmDialog from '../../components/ConfirmDialog'
import { EmptyState, ErrorState, LinkButton, LoadingState, PageHeader, PersonAvatar, Stat, StatusChip } from '../../components/ui'
import { api } from '../../lib/api'
import { propertyType } from '../../lib/constants'
import { formatDate, formatInWords, formatMoney, percentOf } from '../../lib/format'
import { keys, useApiMutation, useProperty } from '../../lib/queries'
import { toast } from '../../lib/toast'
import { AddPartnerModal, PaymentModal, ShareModal } from './PartnerDialogs'

export default function PropertyDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: property, isPending, error, refetch } = useProperty(id)

  // Which dialog is open. The partner/payment is kept after closing so the closing animation still has data.
  const [dialog, setDialog] = useState(null)
  const [target, setTarget] = useState(null)
  const open = (name, item = null) => {
    setTarget(item)
    setDialog(name)
  }
  const close = () => setDialog(null)
  const dialogProps = (name) => ({ isOpen: dialog === name, onOpenChange: (isOpen) => !isOpen && close() })

  const deleteProperty = useApiMutation(() => api(`/properties/${id}`, { method: 'DELETE' }), {
    invalidates: [keys.dashboard, keys.propertyList, ['people'], keys.saleList, keys.cashbook],
    onSuccess: () => {
      toast.success('Property deleted')
      navigate('/properties', { replace: true })
    },
  })
  const removePartner = useApiMutation((partner) => api(`/partners/${partner.id}`, { method: 'DELETE' }), {
    onSuccess: () => {
      toast.success('Partner removed')
      close()
    },
  })
  const deletePayment = useApiMutation((payment) => api(`/payments/${payment.id}`, { method: 'DELETE' }), {
    onSuccess: () => {
      toast.success('Payment deleted')
      close()
    },
  })
  const splitEqually = useApiMutation(() => api(`/properties/${id}/split-equally`, { method: 'POST' }), {
    onSuccess: () => {
      toast.success('Price divided equally')
      close()
    },
  })
  const showError = (err) => toast.danger(err.message)

  // Every payment of every partner, newest first.
  const payments = useMemo(() => {
    if (!property) return []
    return property.partners
      .flatMap((partner) => partner.payments.map((payment) => ({ ...payment, partner })))
      .sort((a, b) => b.paid_on.localeCompare(a.paid_on) || b.id - a.id)
  }, [property])

  if (isPending) return <LoadingState />
  if (error) return <ErrorState error={error} onRetry={refetch} />

  const type = propertyType(property.type)
  const { totals } = property
  const collected = percentOf(totals.paid_total, property.total_price)
  const partnerCount = property.partners.length

  return (
    <>
      <PageHeader
        back={{ to: '/properties', label: 'Properties' }}
        title={property.title}
        description={
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Chip size="lg" variant="soft" color="accent">
              <type.icon className="size-4" aria-hidden="true" />
              {type.label}
            </Chip>
            {property.sale && (
              <Chip size="lg" variant="soft" color="success">
                Sold
              </Chip>
            )}
            {property.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-4" aria-hidden="true" /> {property.location}
              </span>
            )}
            {property.size && (
              <span className="inline-flex items-center gap-1">
                <Ruler className="size-4" aria-hidden="true" /> {property.size}
              </span>
            )}
            {property.purchase_date && (
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="size-4" aria-hidden="true" /> Bought {formatDate(property.purchase_date)}
              </span>
            )}
          </div>
        }
        actions={
          <>
            {!property.sale && (
              <LinkButton to={`/sales/new?property=${id}`} variant="primary">
                <Handshake className="size-4" aria-hidden="true" />
                Record sale
              </LinkButton>
            )}
            <LinkButton to={`/properties/${id}/edit`} variant="secondary">
              <Pencil className="size-4" aria-hidden="true" />
              Edit
            </LinkButton>
            <Button variant="danger-soft" onPress={() => open('delete-property')}>
              <Trash2 className="size-4" aria-hidden="true" />
              Delete
            </Button>
          </>
        }
      />

      {property.sale && (
        <Alert status="success" className="mb-4">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>
              Sold on {formatDate(property.sale.sold_on)} to {property.sale.buyer_name} for {formatMoney(property.sale.sale_price)}
            </Alert.Title>
            <Alert.Description>The profit or loss and each partner’s money back are on the sale’s page.</Alert.Description>
          </Alert.Content>
          <LinkButton to={`/sales/${property.sale.id}`} size="sm" variant="secondary" className="shrink-0">
            Open sale
          </LinkButton>
        </Alert>
      )}

      {/* Money summary */}
      <Card>
        <Card.Content className="@container gap-5">
          <div className="grid grid-cols-1 gap-3 @xs:grid-cols-2 @xs:gap-4 @3xl:grid-cols-4">
            <Stat label="Total price" value={formatMoney(property.total_price)} hint={formatInWords(property.total_price)} adapt="xs" />
            <Stat label="Collected" value={formatMoney(totals.paid_total)} hint={`${collected}% of the price`} tone="success" adapt="xs" />
            <Stat
              label="Still due"
              value={formatMoney(totals.pending_total)}
              hint={formatInWords(totals.pending_total) || 'Nothing due'}
              tone={totals.pending_total > 0 ? 'warning' : 'success'}
              adapt="xs"
            />
            <Stat label="Partners" value={partnerCount} hint={`They pay in all: ${formatMoney(totals.shares_total)}`} adapt="xs" />
          </div>
          <ProgressBar aria-label="Money collected" value={Math.min(collected, 100)} color={collected >= 100 ? 'success' : 'accent'}>
            <ProgressBar.Track>
              <ProgressBar.Fill />
            </ProgressBar.Track>
          </ProgressBar>
        </Card.Content>
      </Card>

      {totals.unassigned_amount > 0 && partnerCount > 0 && (
        <Alert status="warning" className="mt-4">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>{formatMoney(totals.unassigned_amount)} of the price is not divided yet</Alert.Title>
            <Alert.Description>What the partners have to pay adds up to less than the price. Change an amount or divide the price equally.</Alert.Description>
          </Alert.Content>
        </Alert>
      )}
      {totals.over_assigned_amount > 0 && (
        <Alert status="warning" className="mt-4">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>The partners' amounts are {formatMoney(totals.over_assigned_amount)} more than the price</Alert.Title>
            <Alert.Description>Check the amounts below, or change the property's total price.</Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      {/* Partners */}
      <section className="mt-8" aria-labelledby="partners-heading">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="partners-heading" className="text-lg font-semibold">Partners</h2>
            <p className="text-sm text-muted">Who bought it with you, how much each one has to pay, and what they have paid.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {partnerCount > 0 && (
              <Button variant="secondary" onPress={() => open('split')}>
                <Divide className="size-4" aria-hidden="true" />
                Divide equally
              </Button>
            )}
            <Button onPress={() => open('add-partner')}>
              <UserPlus className="size-4" aria-hidden="true" />
              Add partner
            </Button>
          </div>
        </div>

        {partnerCount === 0 ? (
          <EmptyState
            icon={Users}
            title="No partners yet"
            description="Add the people who bought this property together and how much each one will pay."
            action={
              <Button onPress={() => open('add-partner')}>
                <UserPlus className="size-4" aria-hidden="true" />
                Add partner
              </Button>
            }
          />
        ) : (
          <ul className="flex flex-col gap-3">
            <AnimatePresence initial={false}>
              {property.partners.map((partner) => (
                <motion.li
                  key={partner.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                >
                  <PartnerRow
                    partner={partner}
                    totalPrice={property.total_price}
                    onAddPayment={() => open('payment', partner)}
                    onChangeShare={() => open('share', partner)}
                    onOpenProfile={() => navigate(`/people/${partner.person_id}`)}
                    onRemove={() => open('remove-partner', partner)}
                  />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </section>

      {/* Payments */}
      {partnerCount > 0 && (
        <section className="mt-8" aria-labelledby="payments-heading">
          <h2 id="payments-heading" className="mb-4 text-lg font-semibold">
            Payments <span className="text-base font-normal text-muted">({payments.length})</span>
          </h2>
          {payments.length === 0 ? (
            <EmptyState icon={ReceiptText} title="No payments yet" description="Use “Add payment” on a partner when they pay money." />
          ) : (
            <Card>
              <Card.Content className="p-0">
                {/* On a narrow list the amount goes under the name, so long names still fit. */}
                <ul className="@container divide-y divide-separator">
                  <AnimatePresence initial={false}>
                    {payments.map((payment) => (
                      <motion.li
                        key={payment.id}
                        layout
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0, height: 0 }}
                        className="flex items-center gap-3 px-1 py-3 sm:px-2"
                      >
                        <PersonAvatar person={payment.partner.person} size="sm" />
                        <div className="min-w-0 flex-1 @md:flex @md:items-center @md:gap-3">
                          <div className="min-w-0 @md:flex-1">
                            <p className="truncate text-sm font-medium">{payment.partner.person.name}</p>
                            <p className="truncate text-xs text-muted">
                              {formatDate(payment.paid_on)}
                              {payment.note && ` · ${payment.note}`}
                            </p>
                          </div>
                          <p className="mt-0.5 text-sm font-semibold text-success tabular-nums wrap-anywhere @md:mt-0 @md:shrink-0">
                            +{formatMoney(payment.amount)}
                          </p>
                        </div>
                        {/* Says "Delete" where there is room; on a narrow phone only the bin shows. */}
                        <Button
                          size="sm"
                          variant="outline"
                          aria-label={`Delete payment of ${formatMoney(payment.amount)} by ${payment.partner.person.name}`}
                          onPress={() => open('delete-payment', payment)}
                          className="w-10 shrink-0 px-0 @md:w-auto @md:px-4"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                          <span className="hidden @md:inline">Delete</span>
                        </Button>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              </Card.Content>
            </Card>
          )}
        </section>
      )}

      {property.notes && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">Notes</h2>
          <Card>
            <Card.Content>
              <p className="text-sm whitespace-pre-line">{property.notes}</p>
            </Card.Content>
          </Card>
        </section>
      )}

      {/* Dialogs */}
      <AddPartnerModal property={property} {...dialogProps('add-partner')} />
      <ShareModal partner={target} {...dialogProps('share')} />
      <PaymentModal partner={target} {...dialogProps('payment')} />

      <ConfirmDialog
        {...dialogProps('split')}
        title="Divide the price equally?"
        confirmLabel="Divide equally"
        tone="accent"
        isPending={splitEqually.isPending}
        onConfirm={() => splitEqually.mutate(undefined, { onError: showError })}
      >
        <p>
          Each of the {partnerCount} partners will have to pay about{' '}
          <strong className="text-foreground">{formatMoney(Math.floor(property.total_price / Math.max(partnerCount, 1)))}</strong>.
        </p>
        <p>This replaces the amounts they have to pay now. Payments are not changed.</p>
      </ConfirmDialog>

      <ConfirmDialog
        {...dialogProps('remove-partner')}
        title={`Remove ${target?.person?.name ?? 'partner'}?`}
        confirmLabel="Remove partner"
        isPending={removePartner.isPending}
        onConfirm={() => removePartner.mutate(target, { onError: showError })}
      >
        <p>They will be taken out of this property.</p>
        {target?.payments?.length > 0 && (
          <p className="font-medium text-danger">
            Their {target.payments.length} {target.payments.length === 1 ? 'payment' : 'payments'} ({formatMoney(target.paid_amount)}) will be deleted too.
          </p>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        {...dialogProps('delete-payment')}
        title="Delete this payment?"
        confirmLabel="Delete payment"
        isPending={deletePayment.isPending}
        onConfirm={() => deletePayment.mutate(target, { onError: showError })}
      >
        {target?.amount && (
          <p>
            {formatMoney(target.amount)} paid by {target.partner?.person?.name} on {formatDate(target.paid_on)}.
          </p>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        {...dialogProps('delete-property')}
        title="Delete this property?"
        confirmLabel="Delete property"
        isPending={deleteProperty.isPending}
        onConfirm={() => deleteProperty.mutate(undefined, { onError: showError })}
      >
        <p>
          <strong className="text-foreground">{property.title}</strong> will be deleted with its {partnerCount}{' '}
          {partnerCount === 1 ? 'partner' : 'partners'} and {payments.length} {payments.length === 1 ? 'payment' : 'payments'}.
        </p>
        {property.sale && <p className="font-medium text-danger">Its sale, and the money received and given back for it, will be deleted too.</p>}
        <p>The people stay in your People list.</p>
      </ConfirmDialog>
    </>
  )
}

function PartnerRow({ partner, totalPrice, onAddPayment, onChangeShare, onOpenProfile, onRemove }) {
  const paidPercent = partner.share_amount > 0 ? percentOf(partner.paid_amount, partner.share_amount) : partner.paid_amount > 0 ? 100 : 0

  return (
    // One line (person, amounts, buttons) once the card itself is wide enough for all three
    // without squeezing the amounts; stacked before that.
    <Card className="@container">
      <Card.Content className="gap-4 @5xl:flex-row @5xl:items-center @5xl:gap-6">
        {/* The status sits next to the name at every size, so the amounts get the same
            width in every row (a wider chip would otherwise change their layout). */}
        <div className="flex min-w-0 items-center gap-3 @5xl:w-80 @5xl:shrink-0">
          <PersonAvatar person={partner.person} />
          <div className="min-w-0 flex-1">
            <button type="button" onClick={onOpenProfile} className="block max-w-full truncate rounded text-left text-base font-semibold underline-offset-4 outline-none hover:text-link hover:underline focus-visible:status-focused">
              {partner.person.name}
            </button>
            {partner.person.phone ? (
              // min-h-6: a 24px tall tap target, so a thumb does not hit the name above it.
              <a href={`tel:${partner.person.phone}`} className="inline-flex min-h-6 max-w-full items-center gap-1.5 text-sm text-muted hover:text-foreground">
                <Phone className="size-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{partner.person.phone}</span>
              </a>
            ) : (
              <p className="text-sm text-muted">No phone</p>
            )}
          </div>
          <div className="shrink-0">
            <StatusChip status={partner.status} />
          </div>
        </div>

        {/* One line per amount on a narrow card, three columns once there is room. */}
        <div className="@container min-w-0 flex-1">
          <div className="grid grid-cols-1 gap-2 @sm:grid-cols-3 @sm:gap-3">
            <Stat
              label="Total to pay"
              value={formatMoney(partner.share_amount)}
              hint={`${percentOf(partner.share_amount, totalPrice)}% of price`}
              size="md"
              adapt="sm"
            />
            <Stat label="Paid" value={formatMoney(partner.paid_amount)} tone="success" size="md" adapt="sm" />
            <Stat
              label={partner.extra_amount > 0 ? 'Extra paid' : 'Left'}
              value={formatMoney(partner.extra_amount > 0 ? partner.extra_amount : partner.remaining_amount)}
              tone={partner.remaining_amount > 0 ? 'warning' : 'success'}
              size="md"
              adapt="sm"
            />
            <ProgressBar
              aria-label={`${partner.person.name} paid`}
              value={Math.min(paidPercent, 100)}
              size="sm"
              color={partner.status === 'paid' ? 'success' : 'accent'}
              className="mt-1 @sm:col-span-3 @sm:mt-0"
            >
              <ProgressBar.Track>
                <ProgressBar.Fill />
              </ProgressBar.Track>
            </ProgressBar>
          </div>
        </div>

        {/* Full width on a phone; on wider pages the buttons keep their size, at the right. */}
        <div className="flex items-center gap-2 page-sm:justify-end @5xl:shrink-0">
          <Button size="sm" onPress={onAddPayment} className="flex-1 page-sm:flex-none">
            <HandCoins className="size-4" aria-hidden="true" />
            Add payment
          </Button>
          {/* "More" in words, not a bare ⋮ icon that older users do not know to press. */}
          <Dropdown>
            <Button size="sm" variant="outline" aria-label={`More for ${partner.person.name}`}>
              More
              <ChevronDown className="size-4" aria-hidden="true" />
            </Button>
            <Dropdown.Popover placement="bottom end">
              <Dropdown.Menu
                onAction={(key) => {
                  if (key === 'share') onChangeShare()
                  if (key === 'profile') onOpenProfile()
                  if (key === 'remove') onRemove()
                }}
              >
                <Dropdown.Item id="share" textValue="Change amount">
                  <Pencil className="size-5" aria-hidden="true" />
                  <Label>Change amount</Label>
                </Dropdown.Item>
                <Dropdown.Item id="profile" textValue="Open profile">
                  <Users className="size-5" aria-hidden="true" />
                  <Label>Open profile</Label>
                </Dropdown.Item>
                <Dropdown.Item id="remove" textValue="Remove from property" variant="danger">
                  <Trash2 className="size-5" aria-hidden="true" />
                  <Label>Remove from property</Label>
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown.Popover>
          </Dropdown>
        </div>
      </Card.Content>
    </Card>
  )
}
