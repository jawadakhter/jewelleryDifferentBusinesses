import { Button, Card, Chip, ProgressBar } from '@heroui/react'
import { CalendarDays, HandCoins, IdCard, MapPin, Pencil, Phone, Printer, ReceiptText, Ruler, Trash2, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ConfirmDialog from '../../components/ConfirmDialog'
import { CardTitle, ErrorState, LinkButton, LoadingState, PageHeader, PersonAvatar, Stat } from '../../components/ui'
import { api } from '../../lib/api'
import { propertyType } from '../../lib/constants'
import { formatDate, formatInWords, formatMoney, percentOf, profitOrLoss, todayISO } from '../../lib/format'
import { keys, useApiMutation, useSale } from '../../lib/queries'
import { toast } from '../../lib/toast'
import { PayoutModal, ReceiptModal } from './SaleDialogs'
import { OtherPropertyChip, WorkingOut } from './saleParts'

export default function SaleDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: sale, isPending, error, refetch } = useSale(id)

  const [dialog, setDialog] = useState(null)
  const [target, setTarget] = useState(null)
  const open = (name, item = null) => {
    setTarget(item)
    setDialog(name)
  }
  const close = () => setDialog(null)
  const dialogProps = (name) => ({ isOpen: dialog === name, onOpenChange: (isOpen) => !isOpen && close() })

  const deleteSale = useApiMutation(() => api(`/sales/${id}`, { method: 'DELETE' }), {
    invalidates: [keys.saleList, keys.dashboard, keys.propertyList, keys.cashbook, ['properties', 'detail'], ['people']],
    onSuccess: () => {
      toast.success('Sale deleted')
      navigate('/sales', { replace: true })
    },
  })
  const deleteReceipt = useApiMutation((receipt) => api(`/sale-receipts/${receipt.id}`, { method: 'DELETE' }), {
    onSuccess: () => {
      toast.success('Money received deleted')
      close()
    },
  })
  const deletePayout = useApiMutation((payout) => api(`/sale-payouts/${payout.id}`, { method: 'DELETE' }), {
    onSuccess: () => {
      toast.success('Money given deleted')
      close()
    },
  })
  const showError = (err) => toast.danger(err.message)

  if (isPending) return <LoadingState />
  if (error) return <ErrorState error={error} onRetry={refetch} />

  const own = sale.kind === 'own'
  const { summary } = sale
  const type = propertyType(sale.property.type)
  const result = own ? profitOrLoss(summary.profit) : null
  const nameOf = (partnerId) => sale.partners.find((line) => line.partner_id === partnerId)?.person.name ?? 'Partner'

  return (
    <>
      {/* Only on paper: what this page is and when it was printed. */}
      <div className="mb-4 hidden print:block">
        <p className="text-sm text-muted">Business Portal · Sale statement · Printed on {formatDate(todayISO())}</p>
      </div>

      <PageHeader
        back={{ to: '/sales', label: 'Sales' }}
        title={sale.property.title}
        description={
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            {own ? (
              <Chip size="lg" variant="soft" color="accent">
                <type.icon className="size-4" aria-hidden="true" />
                {type.label}
              </Chip>
            ) : (
              <OtherPropertyChip />
            )}
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-4" aria-hidden="true" /> Sold {formatDate(sale.sold_on)}
            </span>
            {sale.property.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-4" aria-hidden="true" /> {sale.property.location}
              </span>
            )}
            {sale.property.size && (
              <span className="inline-flex items-center gap-1">
                <Ruler className="size-4" aria-hidden="true" /> {sale.property.size}
              </span>
            )}
          </div>
        }
        actions={
          <div className="flex flex-wrap gap-3 print:hidden">
            <Button variant="outline" onPress={() => window.print()}>
              <Printer className="size-4" aria-hidden="true" />
              Print
            </Button>
            <LinkButton to={`/sales/${id}/edit`} variant="secondary">
              <Pencil className="size-4" aria-hidden="true" />
              Edit
            </LinkButton>
            <Button variant="danger-soft" onPress={() => open('delete-sale')}>
              <Trash2 className="size-4" aria-hidden="true" />
              Delete
            </Button>
          </div>
        }
      />

      {/* The four numbers that matter most. */}
      <Card className="print:shadow-none">
        <Card.Content className="@container">
          <div className="grid grid-cols-1 gap-3 @xs:grid-cols-2 @xs:gap-4 @3xl:grid-cols-4 print:grid-cols-4">
            <Stat label="Sold for" value={formatMoney(sale.sale_price)} hint={formatInWords(sale.sale_price)} adapt="xs" />
            {own ? (
              <>
                <Stat
                  label="Bought for"
                  value={formatMoney(summary.purchase_price)}
                  hint={sale.property.purchase_date ? formatDate(sale.property.purchase_date) : formatInWords(summary.purchase_price)}
                  adapt="xs"
                />
                <Stat label={result.label} value={result.value} hint={`For the owners, after commission and costs`} tone={result.tone} adapt="xs" />
                <Stat
                  label="Your commission"
                  value={formatMoney(summary.commission_total)}
                  hint={`Seller ${formatMoney(sale.seller_commission)} · Buyer ${formatMoney(sale.buyer_commission)}`}
                  tone="accent"
                  adapt="xs"
                />
              </>
            ) : (
              <>
                <Stat label="Commission from the seller" value={formatMoney(sale.seller_commission)} adapt="xs" />
                <Stat label="Commission from the buyer" value={formatMoney(sale.buyer_commission)} adapt="xs" />
                <Stat
                  label={summary.your_earning < 0 ? 'Your loss' : 'Your profit'}
                  value={formatMoney(Math.abs(summary.your_earning))}
                  hint={sale.costs > 0 ? `After your costs of ${formatMoney(sale.costs)}` : 'The commission'}
                  tone={summary.your_earning < 0 ? 'danger' : 'success'}
                  adapt="xs"
                />
              </>
            )}
          </div>
        </Card.Content>
      </Card>

      <Card className="mt-4 print:shadow-none">
        <Card.Header>
          <CardTitle className="text-base font-semibold">How the money was worked out</CardTitle>
        </Card.Header>
        <Card.Content>
          <WorkingOut
            kind={sale.kind}
            salePrice={sale.sale_price}
            sellerCommission={sale.seller_commission}
            buyerCommission={sale.buyer_commission}
            costs={sale.costs}
            ownersMoney={summary.owners_money}
            purchasePrice={summary.purchase_price}
            profit={summary.profit}
            yourEarning={summary.your_earning}
            ownPart={sale.own_part ? { ...sale.own_part, saleShare: sale.own_part.sale_share } : null}
            buyerTotal={summary.buyer_total}
          />
        </Card.Content>
      </Card>

      <div className="mt-4 grid grid-cols-1 items-start gap-4 page-lg:grid-cols-2 print:grid-cols-2">
        <PersonCard title="Buyer" person={sale.buyer}>
          {own && (
            <BuyerMoney
              sale={sale}
              onAdd={() => open('receipt')}
              onDelete={(receipt) => open('delete-receipt', receipt)}
            />
          )}
        </PersonCard>

        {own ? (
          <Card className="print:shadow-none">
            <Card.Header>
              <CardTitle className="text-base font-semibold">Owners</CardTitle>
              <Card.Description>
                {sale.partners.length === 0
                  ? 'This property has no partners: all of the money is yours.'
                  : `${sale.partners.length} ${sale.partners.length === 1 ? 'partner' : 'partners'}${sale.own_part ? ', and a part that is yours' : ''}.`}
              </Card.Description>
            </Card.Header>
            <Card.Content className="gap-3">
              {sale.partners.length > 0 && (
                <dl className="flex flex-col gap-1.5 text-sm">
                  <Line label="They had paid" value={formatMoney(summary.partners_paid)} />
                  <Line label="They get back in all" value={formatMoney(summary.gets_back)} />
                  <Line label="Given back so far" value={formatMoney(summary.given_back)} tone="text-success" />
                  <Line label="Still to give" value={formatMoney(summary.left_to_give)} tone={summary.left_to_give > 0 ? 'text-warning' : 'text-success'} />
                </dl>
              )}
              {sale.own_part && (
                <div className="rounded-2xl bg-default/60 p-3 text-sm">
                  <p className="font-semibold">{sale.partners.length === 0 ? 'All of it is yours' : 'Your own part (no partner)'}</p>
                  <p className="text-muted tabular-nums">
                    Cost {formatMoney(sale.own_part.cost)} · Gets {formatMoney(sale.own_part.sale_share)} ·{' '}
                    <span className={sale.own_part.profit < 0 ? 'font-semibold text-danger' : 'font-semibold text-success'}>
                      {profitOrLoss(sale.own_part.profit).label}
                      {sale.own_part.profit !== 0 && ` ${formatMoney(Math.abs(sale.own_part.profit))}`}
                    </span>
                  </p>
                </div>
              )}
            </Card.Content>
          </Card>
        ) : (
          <PersonCard title="Owner (seller)" person={sale.owner}>
            <p className="text-sm text-muted">
              The owner gets <strong className="text-foreground">{formatMoney(summary.owners_money)}</strong>: the sale price less the commission from the seller.
            </p>
          </PersonCard>
        )}
      </div>

      {own && sale.partners.length > 0 && (
        <section className="mt-8" aria-labelledby="partners-heading">
          <h2 id="partners-heading" className="text-lg font-semibold">Money back to the partners</h2>
          <p className="mb-4 text-sm text-muted">What each partner paid, their profit or loss, and what they get back from this sale.</p>
          <ul className="flex flex-col gap-3">
            {sale.partners.map((line) => (
              <li key={line.partner_id}>
                <PartnerLine line={line} onGive={() => open('payout', line)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {own && sale.payouts.length > 0 && (
        <section className="mt-8" aria-labelledby="payouts-heading">
          <h2 id="payouts-heading" className="mb-4 text-lg font-semibold">
            Money given back <span className="text-base font-normal text-muted">({sale.payouts.length})</span>
          </h2>
          <MoneyList
            items={sale.payouts.map((payout) => ({
              key: payout.id,
              title: nameOf(payout.property_partner_id),
              date: payout.paid_on,
              note: payout.note,
              amount: payout.amount,
              tone: 'text-warning',
              sign: '−',
              onDelete: () => open('delete-payout', payout),
              deleteLabel: `Delete ${formatMoney(payout.amount)} given to ${nameOf(payout.property_partner_id)}`,
            }))}
          />
        </section>
      )}

      {sale.notes && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">Notes</h2>
          <Card className="print:shadow-none">
            <Card.Content>
              <p className="text-sm whitespace-pre-line">{sale.notes}</p>
            </Card.Content>
          </Card>
        </section>
      )}

      {own && (
        <p className="mt-6 text-sm print:hidden">
          <Link to={`/properties/${sale.property.id}`} className="font-medium text-link underline underline-offset-4 hover:text-foreground">
            Open the property and its partners
          </Link>
        </p>
      )}

      <ReceiptModal sale={sale} {...dialogProps('receipt')} />
      <PayoutModal sale={sale} line={target?.partner_id ? sale.partners.find((l) => l.partner_id === target.partner_id) : null} {...dialogProps('payout')} />

      <ConfirmDialog
        {...dialogProps('delete-sale')}
        title="Delete this sale?"
        confirmLabel="Delete sale"
        isPending={deleteSale.isPending}
        onConfirm={() => deleteSale.mutate(undefined, { onError: showError })}
      >
        <p>
          The sale of <strong className="text-foreground">{sale.property.title}</strong> to {sale.buyer.name} will be deleted, with the money
          received and given back that was written down for it.
        </p>
        {own && <p>The property and its partners stay, and it shows as not sold again.</p>}
      </ConfirmDialog>

      <ConfirmDialog
        {...dialogProps('delete-receipt')}
        title="Delete this money received?"
        confirmLabel="Delete"
        isPending={deleteReceipt.isPending}
        onConfirm={() => deleteReceipt.mutate(target, { onError: showError })}
      >
        {target?.received_on && (
          <p>
            {formatMoney(target.amount)} from {sale.buyer.name} on {formatDate(target.received_on)}.
          </p>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        {...dialogProps('delete-payout')}
        title="Delete this money given?"
        confirmLabel="Delete"
        isPending={deletePayout.isPending}
        onConfirm={() => deletePayout.mutate(target, { onError: showError })}
      >
        {target?.paid_on && (
          <p>
            {formatMoney(target.amount)} given to {nameOf(target.property_partner_id)} on {formatDate(target.paid_on)}.
          </p>
        )}
      </ConfirmDialog>
    </>
  )
}

/** Name, phone and CNIC of the buyer or the owner. */
function PersonCard({ title, person, children }) {
  return (
    <Card className="print:shadow-none">
      <Card.Header>
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
      </Card.Header>
      <Card.Content className="gap-4">
        <div className="flex items-center gap-3">
          <PersonAvatar person={person} />
          <div className="min-w-0 text-sm">
            <p className="text-base font-semibold wrap-break-word">{person.name}</p>
            {person.phone ? (
              <a href={`tel:${person.phone}`} className="flex min-h-6 w-fit items-center gap-1.5 text-muted hover:text-foreground">
                <Phone className="size-4 shrink-0" aria-hidden="true" />
                {person.phone}
              </a>
            ) : (
              <p className="text-muted">No phone</p>
            )}
            {person.cnic && (
              <p className="flex items-center gap-1.5 text-muted tabular-nums">
                <IdCard className="size-4 shrink-0" aria-hidden="true" />
                {person.cnic}
              </p>
            )}
          </div>
        </div>
        {children}
      </Card.Content>
    </Card>
  )
}

/** What the buyer has paid us so far, and the list of those payments. */
function BuyerMoney({ sale, onAdd, onDelete }) {
  const { summary } = sale
  const paidPercent = percentOf(summary.received, summary.buyer_total)

  return (
    <div className="flex flex-col gap-3 border-t border-separator pt-4">
      <dl className="flex flex-col gap-1.5 text-sm">
        <Line label="Pays in all" value={formatMoney(summary.buyer_total)} />
        <Line label="Received" value={formatMoney(summary.received)} tone="text-success" />
        <Line label="Still to receive" value={formatMoney(summary.to_receive)} tone={summary.to_receive > 0 ? 'text-warning' : 'text-success'} />
      </dl>
      <ProgressBar aria-label="Money received from the buyer" value={Math.min(paidPercent, 100)} size="sm" color={summary.to_receive > 0 ? 'accent' : 'success'}>
        <ProgressBar.Track>
          <ProgressBar.Fill />
        </ProgressBar.Track>
      </ProgressBar>
      {sale.receipts.length > 0 && (
        <MoneyList
          items={sale.receipts.map((receipt) => ({
            key: receipt.id,
            title: formatDate(receipt.received_on),
            note: receipt.note,
            amount: receipt.amount,
            tone: 'text-success',
            sign: '+',
            onDelete: () => onDelete(receipt),
            deleteLabel: `Delete ${formatMoney(receipt.amount)} received on ${formatDate(receipt.received_on)}`,
          }))}
          compact
        />
      )}
      {summary.to_receive > 0 && (
        <Button onPress={onAdd} className="page-sm:self-start print:hidden">
          <Wallet className="size-4" aria-hidden="true" />
          Add money received
        </Button>
      )}
    </div>
  )
}

const GIVE_STATUS = {
  done: { label: 'Paid back', color: 'success' },
  part: { label: 'Part paid back', color: 'warning' },
  none: { label: 'Not paid back', color: 'danger' },
  nothing: { label: 'Nothing to give', color: 'default' },
}

function giveStatus(line) {
  if (line.gets_back <= 0) return GIVE_STATUS.nothing
  if (line.left_to_give === 0) return GIVE_STATUS.done
  return line.given_back > 0 ? GIVE_STATUS.part : GIVE_STATUS.none
}

/** One partner: what they paid, their profit or loss, and what they get back. */
function PartnerLine({ line, onGive }) {
  const status = giveStatus(line)
  const change = profitOrLoss(line.profit)

  return (
    <Card className="@container print:shadow-none">
      <Card.Content className="gap-4 @5xl:flex-row @5xl:items-center @5xl:gap-6">
        <div className="flex min-w-0 items-center gap-3 @5xl:w-72 @5xl:shrink-0">
          <PersonAvatar person={line.person} />
          <div className="min-w-0 flex-1">
            <Link to={`/people/${line.person_id}`} className="block truncate rounded text-base font-semibold underline-offset-4 outline-none hover:text-link hover:underline focus-visible:status-focused">
              {line.person.name}
            </Link>
            <p className="text-sm text-muted">{line.person.phone || 'No phone'}</p>
          </div>
          <Chip size="lg" variant="soft" color={status.color} className="shrink-0">
            {status.label}
          </Chip>
        </div>

        <div className="@container min-w-0 flex-1">
          <div className="grid grid-cols-1 gap-2 @sm:grid-cols-3 @sm:gap-3 @2xl:grid-cols-5">
            <Stat
              label="Had paid"
              value={formatMoney(line.paid)}
              hint={line.unpaid > 0 ? `${formatMoney(line.unpaid)} was not paid` : undefined}
              size="md"
              adapt="sm"
            />
            <Stat label={change.label} value={change.value} tone={change.tone} size="md" adapt="sm" />
            <Stat
              label={line.gets_back < 0 ? 'Still owes' : 'Gets back'}
              value={formatMoney(Math.abs(line.gets_back))}
              tone={line.gets_back < 0 ? 'danger' : 'default'}
              size="md"
              adapt="sm"
            />
            <Stat label="Given back" value={formatMoney(line.given_back)} tone="success" size="md" adapt="sm" />
            <Stat
              label="Still to give"
              value={formatMoney(line.left_to_give)}
              hint={line.over_given > 0 ? `${formatMoney(line.over_given)} too much was given` : undefined}
              tone={line.left_to_give > 0 ? 'warning' : 'success'}
              size="md"
              adapt="sm"
            />
          </div>
        </div>

        {/* On a wide card the button's place is kept even when there is nothing to give, so
            the amounts line up in every row. */}
        <div className={`page-sm:justify-end @5xl:w-36 @5xl:shrink-0 print:hidden ${line.left_to_give > 0 ? 'flex' : 'hidden @5xl:flex'}`}>
          {line.left_to_give > 0 && (
            <Button size="sm" onPress={onGive} className="flex-1 page-sm:flex-none">
              <HandCoins className="size-4" aria-hidden="true" />
              Give money
            </Button>
          )}
        </div>
      </Card.Content>
    </Card>
  )
}

function Line({ label, value, tone = '' }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className={`text-right font-semibold tabular-nums ${tone}`}>{value}</dd>
    </div>
  )
}

/** A list of amounts with a date and note, each with a Delete button. */
function MoneyList({ items, compact = false }) {
  const list = (
    <ul className="@container divide-y divide-separator">
      {items.map((item) => (
        <li key={item.key} className="flex items-center gap-3 px-1 py-3 sm:px-2">
          {!compact && <ReceiptText className="size-5 shrink-0 text-muted" aria-hidden="true" />}
          <div className="min-w-0 flex-1 @md:flex @md:items-center @md:gap-3">
            <div className="min-w-0 @md:flex-1">
              <p className="truncate text-sm font-medium">{item.title}</p>
              <p className="truncate text-xs text-muted">{[item.date && formatDate(item.date), item.note].filter(Boolean).join(' · ') || ' '}</p>
            </div>
            <p className={`mt-0.5 text-sm font-semibold tabular-nums wrap-anywhere @md:mt-0 @md:shrink-0 ${item.tone}`}>
              {item.sign}
              {formatMoney(item.amount)}
            </p>
          </div>
          <Button size="sm" variant="outline" aria-label={item.deleteLabel} onPress={item.onDelete} className="w-10 shrink-0 px-0 @md:w-auto @md:px-4 print:hidden">
            <Trash2 className="size-4" aria-hidden="true" />
            <span className="hidden @md:inline">Delete</span>
          </Button>
        </li>
      ))}
    </ul>
  )

  if (compact) return <div className="rounded-2xl border border-border">{list}</div>
  return (
    <Card className="print:shadow-none">
      <Card.Content className="p-0">{list}</Card.Content>
    </Card>
  )
}
