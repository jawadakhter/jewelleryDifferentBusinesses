// Parts shared by the sale form, the sale page and the sales list.
import { Chip } from '@heroui/react'
import { Handshake } from 'lucide-react'
import { formatMoney, profitOrLoss } from '../../lib/format'

/**
 * How the money of a sale is worked out, in three short columns: what the owners get and
 * the profit or loss, what you earn, and what the buyer pays. Works with the numbers the
 * server sends and with the ones the form works out while typing.
 */
export function WorkingOut({ kind, salePrice, sellerCommission, buyerCommission, costs, ownersMoney, purchasePrice, profit, yourEarning, ownPart, buyerTotal }) {
  const own = kind === 'own'
  const result = own ? profitOrLoss(profit) : null
  const commission = sellerCommission + buyerCommission
  const showsTotal = (own && ownPart) || (!own && costs > 0)
  let earningLabel = showsTotal ? 'You earn in all' : 'Your commission'
  if (yourEarning < 0) earningLabel = 'Your loss in all'

  return (
    <div className="@container">
      <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-3">
        <Group title={own ? 'The owners' : 'The owner'}>
          <Row label="Sale price" value={formatMoney(salePrice)} />
          {sellerCommission > 0 && <Row label="Commission from the seller's side" value={`− ${formatMoney(sellerCommission)}`} />}
          {own && costs > 0 && <Row label="Other costs" value={`− ${formatMoney(costs)}`} />}
          <Row label={own ? 'Money for the owners' : 'The owner gets'} value={formatMoney(ownersMoney)} strong />
          {own && (
            <>
              <Row label="Bought for" value={`− ${formatMoney(purchasePrice)}`} />
              <Row label={result.label} value={result.value} tone={result.tone} strong />
            </>
          )}
        </Group>

        <Group title="You">
          <Row label="Commission from the seller's side" value={formatMoney(sellerCommission)} />
          <Row label="Commission from the buyer" value={formatMoney(buyerCommission)} />
          {showsTotal && <Row label="Commission in all" value={formatMoney(commission)} />}
          {!own && costs > 0 && <Row label="Your costs" value={`− ${formatMoney(costs)}`} />}
          {own && ownPart && (
            <Row
              label={ownPart.profit < 0 ? 'Loss on your own part' : 'Profit on your own part'}
              value={`${ownPart.profit < 0 ? '−' : '+'} ${formatMoney(Math.abs(ownPart.profit))}`}
            />
          )}
          <Row label={earningLabel} value={formatMoney(Math.abs(yourEarning))} tone={yourEarning < 0 ? 'danger' : 'success'} strong />
        </Group>

        <Group title="The buyer">
          <Row label="Sale price" value={formatMoney(salePrice)} />
          {buyerCommission > 0 && <Row label="Commission" value={`+ ${formatMoney(buyerCommission)}`} />}
          <Row label="Pays in all" value={formatMoney(buyerTotal)} strong />
        </Group>
      </div>
    </div>
  )
}

const TONES = { default: '', success: 'text-success', danger: 'text-danger', warning: 'text-warning' }

function Group({ title, children }) {
  return (
    <section className="rounded-2xl bg-default/50 p-4">
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      <dl className="flex flex-col">{children}</dl>
    </section>
  )
}

/** One line of the working out: label on the left, amount on the right. */
function Row({ label, value, tone = 'default', strong = false }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 py-1.5 text-sm ${strong ? 'mt-1 border-t-2 border-separator pt-2.5' : ''}`}>
      <dt className={strong ? 'font-semibold' : 'text-muted'}>{label}</dt>
      <dd className={`text-right tabular-nums whitespace-nowrap ${strong ? 'text-base font-semibold' : 'font-medium'} ${TONES[tone]}`}>{value}</dd>
    </div>
  )
}

/** Marks a sale of someone else's property, where only the commission is ours. */
export function OtherPropertyChip({ size = 'lg' }) {
  return (
    <Chip size={size} variant="soft" color="default">
      <Handshake className="size-4" aria-hidden="true" />
      Someone else's property
    </Chip>
  )
}

/** "Profit Rs 2,300,000" in green, or "Loss Rs 400,000" in red. */
export function ProfitAmount({ amount, className = '' }) {
  const result = profitOrLoss(amount)
  return (
    <span className={`font-semibold tabular-nums ${TONES[result.tone]} ${className}`}>
      {result.label}
      {amount !== 0 && ` ${result.value}`}
    </span>
  )
}
