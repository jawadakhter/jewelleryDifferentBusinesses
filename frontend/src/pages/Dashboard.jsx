import { Card, ProgressBar } from '@heroui/react'
import { motion } from 'framer-motion'
import { ChevronRight, HandCoins, Plus, ReceiptText, Users, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/context'
import { CardTitle, EmptyState, ErrorState, LinkButton, LoadingState, PageHeader, PersonAvatar, Stat, StatusChip } from '../components/ui'
import { PROPERTY_TYPES } from '../lib/constants'
import { formatDate, formatInWords, formatMoney, percentOf, profitOrLoss } from '../lib/format'
import { useDashboard } from '../lib/queries'

const list = { show: { transition: { staggerChildren: 0.05 } } }
const item = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.3 } } }

export default function Dashboard() {
  const { user } = useAuth()
  const { data, isPending, error, refetch } = useDashboard()

  const header = (
    <PageHeader
      title={`Welcome, ${user.name}`}
      description="How your jointly bought properties stand today."
      actions={
        <LinkButton to="/properties/new">
          <Plus className="size-4" aria-hidden="true" />
          Add property
        </LinkButton>
      }
    />
  )

  if (isPending) return (<>{header}<LoadingState /></>)
  if (error) return (<>{header}<ErrorState error={error} onRetry={refetch} /></>)

  if (data.properties_count === 0) {
    return (
      <>
        {header}
        <EmptyState
          icon={Wallet}
          title="No properties yet"
          description="Add a plot, house or shop, then add the people who bought it together and the money each one paid."
          action={
            <LinkButton to="/properties/new">
              <Plus className="size-4" aria-hidden="true" />
              Add your first property
            </LinkButton>
          }
        />
      </>
    )
  }

  const { totals, partner_status: status } = data
  // Share of all prices that is paid. Money paid above a property's price is left out.
  const collectedPercent = percentOf(totals.value - totals.pending, totals.value)

  return (
    <>
      {header}

      <motion.div variants={list} initial="hidden" animate="show" className="grid grid-cols-2 gap-3 sm:gap-4 page-lg:grid-cols-4">
        {PROPERTY_TYPES.map(({ key, plural, icon: Icon }) => (
          <motion.div key={key} variants={item}>
            <Link to={`/properties?type=${key}`} className="group block h-full rounded-3xl focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none">
              <Card className="h-full transition-shadow group-hover:shadow-md">
                <Card.Content className="gap-3">
                  <div className="flex items-center justify-between">
                    <span className="grid size-10 place-items-center rounded-xl bg-accent-soft text-accent">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <ChevronRight className="size-4 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-3xl font-semibold tabular-nums">{data.types[key].count}</p>
                    <p className="text-sm font-medium">{plural}</p>
                  </div>
                  <p className="truncate text-xs text-muted">{formatMoney(data.types[key].value)} total</p>
                </Card.Content>
              </Card>
            </Link>
          </motion.div>
        ))}

        <motion.div variants={item}>
          <Link to="/people" className="group block h-full rounded-3xl focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none">
            <Card className="h-full transition-shadow group-hover:shadow-md">
              <Card.Content className="gap-3">
                <div className="flex items-center justify-between">
                  <span className="grid size-10 place-items-center rounded-xl bg-accent-soft text-accent">
                    <Users className="size-5" aria-hidden="true" />
                  </span>
                  <ChevronRight className="size-4 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-3xl font-semibold tabular-nums">{data.people_count}</p>
                  <p className="text-sm font-medium">People</p>
                </div>
                <p className="truncate text-xs text-muted">Partners in your properties</p>
              </Card.Content>
            </Card>
          </Link>
        </motion.div>
      </motion.div>

      <motion.div variants={item} initial="hidden" animate="show" className="mt-4">
        <Card>
          <Card.Header>
            <CardTitle className="text-base font-semibold">Money</CardTitle>
            <Card.Description>All properties together.</Card.Description>
          </Card.Header>
          <Card.Content className="gap-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Stat size="xl" label="Total value" value={formatMoney(totals.value)} hint={formatInWords(totals.value)} />
              <Stat size="xl" label="Collected" value={formatMoney(totals.collected)} hint={formatInWords(totals.collected)} tone="success" />
              <Stat size="xl" label="Still due" value={formatMoney(totals.pending)} hint={formatInWords(totals.pending)} tone={totals.pending > 0 ? 'warning' : 'success'} />
            </div>
            <ProgressBar aria-label="Money collected" value={collectedPercent} color="success">
              <div className="mb-2 flex justify-between text-xs text-muted">
                <span>Collected from partners</span>
                <span className="font-medium text-foreground tabular-nums">{collectedPercent}%</span>
              </div>
              <ProgressBar.Track>
                <ProgressBar.Fill />
              </ProgressBar.Track>
            </ProgressBar>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <span><strong className="tabular-nums">{status.paid}</strong> <span className="text-muted">partners paid in full</span></span>
              <span><strong className="tabular-nums">{status.partial}</strong> <span className="text-muted">paid part</span></span>
              <span><strong className="tabular-nums">{status.unpaid}</strong> <span className="text-muted">paid nothing yet</span></span>
            </div>
          </Card.Content>
        </Card>
      </motion.div>

      <motion.div variants={item} initial="hidden" animate="show" className="mt-4">
        <SalesCard sales={data.sales} />
      </motion.div>

      <div className="mt-4 grid grid-cols-1 gap-4 page-lg:grid-cols-2">
        <motion.div variants={item} initial="hidden" animate="show">
          <Card className="h-full">
            <Card.Header>
              <CardTitle className="text-base font-semibold">Still has to pay</CardTitle>
              <Card.Description>Partners with the most money left to pay.</Card.Description>
            </Card.Header>
            <Card.Content>
              {data.pending_partners.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted">Everyone has paid in full.</p>
              ) : (
                <ul className="-mx-2 divide-y divide-separator">
                  {data.pending_partners.map((partner) => (
                    <li key={partner.id}>
                      <Link to={`/properties/${partner.property_id}`} className="flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-default/50">
                        <PersonAvatar person={partner.person} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{partner.person.name}</p>
                          <p className="truncate text-xs text-muted">{partner.property.title}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold text-warning tabular-nums">{formatMoney(partner.remaining_amount)}</p>
                          <StatusChip status={partner.status} />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card.Content>
          </Card>
        </motion.div>

        <motion.div variants={item} initial="hidden" animate="show">
          <Card className="h-full">
            <Card.Header>
              <CardTitle className="text-base font-semibold">Latest payments</CardTitle>
              <Card.Description>The last money that came in.</Card.Description>
            </Card.Header>
            <Card.Content>
              {data.recent_payments.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-6 text-center text-sm text-muted">
                  <ReceiptText className="size-6" aria-hidden="true" />
                  No payments recorded yet.
                </div>
              ) : (
                <ul className="-mx-2 divide-y divide-separator">
                  {data.recent_payments.map((payment) => (
                    <li key={payment.id}>
                      <Link to={`/properties/${payment.partner.property_id}`} className="flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-default/50">
                        <PersonAvatar person={payment.partner.person} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{payment.partner.person.name}</p>
                          <p className="truncate text-xs text-muted">
                            {payment.partner.property.title} · {formatDate(payment.paid_on)}
                          </p>
                        </div>
                        <p className="text-sm font-semibold text-success tabular-nums">+{formatMoney(payment.amount)}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card.Content>
          </Card>
        </motion.div>
      </div>
    </>
  )
}

/** Properties sold so far: the money, the profit or loss, the commission, what is still open. */
function SalesCard({ sales }) {
  const profit = profitOrLoss(sales.profit)

  return (
    <Card>
      <Card.Header className="flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle className="text-base font-semibold">Sales</CardTitle>
          <Card.Description>
            {sales.count === 0 ? 'No property sold yet.' : `${sales.count} ${sales.count === 1 ? 'property' : 'properties'} sold.`}
          </Card.Description>
        </div>
        <LinkButton to={sales.count === 0 ? '/sales/new' : '/sales'} variant="secondary" size="sm">
          <HandCoins className="size-4" aria-hidden="true" />
          {sales.count === 0 ? 'Record a sale' : 'Open sales'}
        </LinkButton>
      </Card.Header>
      {sales.count > 0 && (
        <Card.Content className="gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Stat size="xl" label="Sold for" value={formatMoney(sales.sold_total)} hint={formatInWords(sales.sold_total)} />
            <Stat size="xl" label={profit.label} value={profit.value} hint="On our own properties" tone={profit.tone} />
            <Stat size="xl" label="Your commission" value={formatMoney(sales.commission)} hint={formatInWords(sales.commission)} tone="accent" />
          </div>
          {(sales.left_to_give > 0 || sales.to_receive > 0) && (
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              {sales.to_receive > 0 && (
                <span>
                  <strong className="text-warning tabular-nums">{formatMoney(sales.to_receive)}</strong>{' '}
                  <span className="text-muted">still to come from buyers</span>
                </span>
              )}
              {sales.left_to_give > 0 && (
                <span>
                  <strong className="text-warning tabular-nums">{formatMoney(sales.left_to_give)}</strong>{' '}
                  <span className="text-muted">still to give back to partners</span>
                </span>
              )}
            </div>
          )}
        </Card.Content>
      )}
    </Card>
  )
}
