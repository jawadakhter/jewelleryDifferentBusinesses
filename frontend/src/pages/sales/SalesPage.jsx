import { Card, Chip, SearchField, Tabs } from '@heroui/react'
import { HandCoins, MapPin, Plus, SearchX } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CardTitle, EmptyState, ErrorState, LinkButton, LoadingState, PageHeader, Stat } from '../../components/ui'
import { propertyType } from '../../lib/constants'
import { formatDate, formatInWords, formatMoney, profitOrLoss } from '../../lib/format'
import { usePrefetch, useSales } from '../../lib/queries'
import { saleMatches } from './saleMath'
import { ProfitAmount } from './saleParts'

const KINDS = [
  { key: 'all', label: 'All' },
  { key: 'own', label: 'Our properties' },
  { key: 'other', label: 'Someone else’s' },
]

export default function SalesPage() {
  const { data: sales, isPending, error, refetch } = useSales()
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const query = useDeferredValue(search).trim().toLowerCase()
  const kind = KINDS.some((k) => k.key === searchParams.get('kind')) ? searchParams.get('kind') : 'all'

  const shown = useMemo(
    () => (sales ?? []).filter((sale) => (kind === 'all' || sale.kind === kind) && saleMatches(sale, query)),
    [sales, kind, query],
  )

  const header = (
    <PageHeader
      title="Sales"
      description="Properties that were sold: the buyer, the commission, the profit or loss, and each partner’s money back."
      actions={
        <LinkButton to="/sales/new">
          <Plus className="size-4" aria-hidden="true" />
          Record a sale
        </LinkButton>
      }
    />
  )

  if (isPending) return (<>{header}<LoadingState /></>)
  if (error) return (<>{header}<ErrorState error={error} onRetry={refetch} /></>)

  if (sales.length === 0) {
    return (
      <>
        {header}
        <EmptyState
          icon={HandCoins}
          title="No sales yet"
          description="When a property is sold, record it here. The profit or loss and each partner’s money back are worked out for you."
          action={
            <LinkButton to="/sales/new">
              <Plus className="size-4" aria-hidden="true" />
              Record a sale
            </LinkButton>
          }
        />
      </>
    )
  }

  const counts = { all: sales.length, own: sales.filter((s) => s.kind === 'own').length, other: sales.filter((s) => s.kind === 'other').length }
  const totals = shown.reduce(
    (sum, sale) => ({
      sold: sum.sold + sale.sale_price,
      profit: sum.profit + (sale.summary.profit ?? 0),
      commission: sum.commission + sale.summary.commission_total,
      leftToGive: sum.leftToGive + sale.summary.left_to_give,
    }),
    { sold: 0, profit: 0, commission: 0, leftToGive: 0 },
  )
  const profit = profitOrLoss(totals.profit)

  return (
    <>
      {header}

      <Card className="mb-5">
        <Card.Content className="@container">
          <div className="grid grid-cols-1 gap-3 @xs:grid-cols-2 @xs:gap-4 @3xl:grid-cols-4">
            <Stat label="Sold for" value={formatMoney(totals.sold)} hint={`${shown.length} ${shown.length === 1 ? 'sale' : 'sales'}`} adapt="xs" />
            <Stat label={profit.label} value={profit.value} hint="On our own properties" tone={profit.tone} adapt="xs" />
            <Stat label="Your commission" value={formatMoney(totals.commission)} hint={formatInWords(totals.commission)} tone="accent" adapt="xs" />
            <Stat
              label="Still to give partners"
              value={formatMoney(totals.leftToGive)}
              hint={totals.leftToGive > 0 ? formatInWords(totals.leftToGive) : 'Everyone has got their money'}
              tone={totals.leftToGive > 0 ? 'warning' : 'success'}
              adapt="xs"
            />
          </div>
        </Card.Content>
      </Card>

      <Tabs
        selectedKey={kind}
        onSelectionChange={(key) => setSearchParams(key === 'all' ? {} : { kind: key }, { replace: true })}
        className="gap-0"
      >
        <div className="mb-5 flex flex-col gap-3 page-md:flex-row page-md:items-center page-md:justify-between">
          <Tabs.ListContainer>
            <Tabs.List aria-label="Whose property" className="grid w-full grid-cols-3 page-sm:flex page-sm:w-max">
              {KINDS.map(({ key, label }) => (
                <Tabs.Tab key={key} id={key} className="h-auto min-h-10 px-2 py-1 leading-snug page-sm:whitespace-nowrap">
                  {label}
                  <span className="ms-1.5 text-xs text-muted tabular-nums">{counts[key]}</span>
                  <Tabs.Indicator />
                </Tabs.Tab>
              ))}
            </Tabs.List>
          </Tabs.ListContainer>

          <SearchField aria-label="Search sales" value={search} onChange={setSearch} className="page-md:w-96">
            <SearchField.Group>
              <SearchField.SearchIcon />
              <SearchField.Input placeholder="Property, buyer or owner" />
              <SearchField.ClearButton />
            </SearchField.Group>
          </SearchField>
        </div>

        <Tabs.Panel id={kind} className="mt-0 p-0">
          {shown.length === 0 ? (
            <EmptyState icon={SearchX} title="Nothing found" description="Try another choice or search word." />
          ) : (
            <div className="grid grid-cols-1 gap-4 page-sm:grid-cols-2 page-lg:grid-cols-3">
              {shown.map((sale) => (
                <SaleCard key={sale.id} sale={sale} />
              ))}
            </div>
          )}
        </Tabs.Panel>
      </Tabs>
    </>
  )
}

function SaleCard({ sale }) {
  const type = propertyType(sale.property.type)
  const own = sale.kind === 'own'
  const { summary } = sale
  const prefetch = usePrefetch()
  const settled = (summary.to_receive ?? 0) === 0 && summary.left_to_give === 0

  return (
    <Link
      to={`/sales/${sale.id}`}
      onPointerEnter={() => prefetch.sale(sale.id)}
      onFocus={() => prefetch.sale(sale.id)}
      className="group block h-full rounded-3xl focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
    >
      <Card className="h-full transition-shadow group-hover:shadow-md">
        <Card.Header className="flex-row items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
            <type.icon className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <CardTitle className="line-clamp-2 text-base font-semibold wrap-break-word">{sale.property.title}</CardTitle>
            <Card.Description className="text-sm">
              Sold {formatDate(sale.sold_on)} to <span className="font-medium text-foreground">{sale.buyer.name}</span>
            </Card.Description>
            {sale.property.location && (
              <p className="mt-0.5 flex min-w-0 items-center gap-1 text-xs text-muted">
                <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{sale.property.location}</span>
              </p>
            )}
          </div>
        </Card.Header>

        <Card.Content className="gap-2">
          <span className="text-xl font-semibold tabular-nums">{formatMoney(sale.sale_price)}</span>
          <dl className="flex flex-col gap-1 text-sm">
            {own ? (
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted">Bought for {formatMoney(summary.purchase_price)}</dt>
                <dd><ProfitAmount amount={summary.profit} /></dd>
              </div>
            ) : (
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted">Owner</dt>
                <dd className="truncate font-medium">{sale.owner.name}</dd>
              </div>
            )}
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-muted">Your commission</dt>
              <dd className="font-semibold text-accent tabular-nums">{formatMoney(summary.commission_total)}</dd>
            </div>
          </dl>
        </Card.Content>

        <Card.Footer className="mt-auto flex flex-wrap gap-2">
          {!own && <Chip size="sm" variant="soft">Someone else’s property</Chip>}
          {summary.to_receive > 0 && (
            <Chip size="sm" variant="soft" color="warning">Buyer still to pay {formatMoney(summary.to_receive)}</Chip>
          )}
          {summary.left_to_give > 0 && (
            <Chip size="sm" variant="soft" color="warning">To give partners {formatMoney(summary.left_to_give)}</Chip>
          )}
          {own && settled && <Chip size="sm" variant="soft" color="success">All money settled</Chip>}
        </Card.Footer>
      </Card>
    </Link>
  )
}
