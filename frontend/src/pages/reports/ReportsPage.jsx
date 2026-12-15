import { Button, Card, Chip, Label, Radio, RadioGroup, SearchField, Tabs } from '@heroui/react'
import { Building2, Check, Download, Printer, SearchX, Users } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { EmptyState, ErrorState, LoadingState, PageHeader, Stat, StatusChip } from '../../components/ui'
import { PAYMENT_STATUS, PROPERTY_TYPES, propertyType } from '../../lib/constants'
import { formatDate, formatInWords, formatMoney, todayISO } from '../../lib/format'
import { usePeople, useProperties } from '../../lib/queries'
import { buildPeopleRows, downloadCsv, peopleTotals, propertyStatus, propertyTotals, sortProperties } from './reportData'

// A report prints across the page: its tables have many money columns. Only applies while
// this page is open.
const PRINT_PAGE = '@page { size: A4 landscape; margin: 12mm; }'

export default function ReportsPage() {
  const properties = useProperties()
  const people = usePeople()
  const [searchParams, setSearchParams] = useSearchParams()
  const report = searchParams.get('report') === 'people' ? 'people' : 'properties'

  const header = (
    <div className="print:hidden">
      <PageHeader title="Reports" description="Money in each property and with each person. Print a report or download it for Excel." />
    </div>
  )

  if (properties.isPending || people.isPending) return (<>{header}<LoadingState /></>)
  const error = properties.error ?? people.error
  if (error) {
    const retry = () => {
      properties.refetch()
      people.refetch()
    }
    return (<>{header}<ErrorState error={error} onRetry={retry} /></>)
  }

  return (
    <>
      <style>{PRINT_PAGE}</style>
      {header}
      <Tabs
        selectedKey={report}
        onSelectionChange={(key) => setSearchParams(key === 'people' ? { report: 'people' } : {}, { replace: true })}
        className="gap-0"
      >
        <Tabs.ListContainer className="mb-5 print:hidden">
          <Tabs.List aria-label="Which report" className="grid w-full grid-cols-2 page-sm:flex page-sm:w-max">
            <Tabs.Tab id="properties" className="gap-2 whitespace-nowrap">
              <Building2 className="size-4" aria-hidden="true" />
              Properties
              <Tabs.Indicator />
            </Tabs.Tab>
            <Tabs.Tab id="people" className="gap-2 whitespace-nowrap">
              <Users className="size-4" aria-hidden="true" />
              People
              <Tabs.Indicator />
            </Tabs.Tab>
          </Tabs.List>
        </Tabs.ListContainer>

        <Tabs.Panel id="properties" className="mt-0 p-0">
          <PropertiesReport properties={properties.data} />
        </Tabs.Panel>
        <Tabs.Panel id="people" className="mt-0 p-0">
          <PeopleReport people={people.data} properties={properties.data} />
        </Tabs.Panel>
      </Tabs>
    </>
  )
}

/* ---------------------------- */
/* Properties report            */
/* ---------------------------- */

const PROPERTY_SHOW = [
  { value: 'all', label: 'All' },
  { value: 'due', label: 'Money still due' },
  { value: 'paid', label: 'Fully paid' },
]

const PROPERTY_DETAIL = [
  { value: 'totals', label: 'Totals only' },
  { value: 'details', label: 'With each partner' },
]

function PropertiesReport({ properties }) {
  const [type, setType] = useState('all')
  const [show, setShow] = useState('all')
  const [detail, setDetail] = useState('totals')
  const [search, setSearch] = useState('')
  const query = useDeferredValue(search).trim().toLowerCase()

  const rows = useMemo(
    () =>
      sortProperties(properties).filter(
        (p) =>
          (type === 'all' || p.type === type) &&
          (show === 'all' || (show === 'due' ? p.totals.pending_total > 0 : p.totals.pending_total <= 0)) &&
          (!query || p.title.toLowerCase().includes(query) || (p.location ?? '').toLowerCase().includes(query)),
      ),
    [properties, type, show, query],
  )
  const totals = propertyTotals(rows)
  const withPartners = detail === 'details'
  const count = `${rows.length} ${rows.length === 1 ? 'property' : 'properties'}`

  const filterText = [
    `Type: ${type === 'all' ? 'All' : propertyType(type).plural}`,
    `Show: ${PROPERTY_SHOW.find((o) => o.value === show).label}`,
    query && `Search: "${search.trim()}"`,
  ]
    .filter(Boolean)
    .join(' · ')

  function download() {
    const head = ['Property', 'Type', 'Location', 'Size', 'Bought', 'Price', 'Collected', 'Still due', 'Status']
    const base = (p) => [
      p.title,
      propertyType(p.type).label,
      p.location ?? '',
      p.size ?? '',
      p.purchase_date ?? '',
      p.total_price,
      p.totals.paid_total,
      p.totals.pending_total,
      PAYMENT_STATUS[propertyStatus(p)].label,
    ]
    const data = withPartners
      ? [
          [...head, 'Partner', 'Phone', 'Total to pay', 'Paid', 'Left', 'Extra paid', 'Partner status'],
          ...rows.flatMap((p) =>
            p.partners.length === 0
              ? [base(p)]
              : p.partners.map((pt) => [
                  ...base(p),
                  pt.person.name,
                  pt.person.phone ?? '',
                  pt.share_amount,
                  pt.paid_amount,
                  pt.remaining_amount,
                  pt.extra_amount,
                  PAYMENT_STATUS[pt.status].label,
                ]),
          ),
        ]
      : [
          [...head, 'Partners'],
          ...rows.map((p) => [...base(p), p.totals.partners_count]),
          ['Total', '', '', '', '', totals.price, totals.collected, totals.due, '', totals.partners],
        ]
    downloadCsv(`properties-report-${todayISO()}.csv`, data)
  }

  return (
    <ReportLayout
      title="Properties report"
      count={count}
      filterText={filterText}
      onDownload={download}
      isEmpty={rows.length === 0}
      filters={
        <>
          <ChoiceGroup
            label="Type"
            value={type}
            onChange={setType}
            options={[{ value: 'all', label: 'All' }, ...PROPERTY_TYPES.map((t) => ({ value: t.key, label: t.plural }))]}
          />
          <ChoiceGroup label="Show" value={show} onChange={setShow} options={PROPERTY_SHOW} />
          <ChoiceGroup label="Detail" value={detail} onChange={setDetail} options={PROPERTY_DETAIL} />
          <ReportSearch value={search} onChange={setSearch} placeholder="Name or location" />
        </>
      }
      stats={[
        { label: 'Properties', value: rows.length },
        { label: 'Total price', value: formatMoney(totals.price), hint: formatInWords(totals.price) },
        { label: 'Collected', value: formatMoney(totals.collected), hint: formatInWords(totals.collected), tone: 'success' },
        {
          label: 'Still due',
          value: formatMoney(totals.due),
          hint: formatInWords(totals.due) || 'Nothing due',
          tone: totals.due > 0 ? 'warning' : 'success',
        },
      ]}
    >
      {/* A table on a wide page and on paper; cards on a phone. */}
      <TableFrame>
        <thead>
          <tr className={HEAD_ROW}>
            <th scope="col" className={TH}>Property</th>
            <th scope="col" className={TH}>Type</th>
            <th scope="col" className={TH}>Bought</th>
            <th scope="col" className={TH_NUM}>Price</th>
            <th scope="col" className={TH_NUM}>Collected</th>
            <th scope="col" className={TH_NUM}>Still due</th>
            <th scope="col" className={TH_NUM}>Partners</th>
            <th scope="col" className={TH}>Status</th>
          </tr>
        </thead>
        {rows.map((p) => (
          <tbody key={p.id} className="border-b border-separator">
            <tr>
              <td className={TD}>
                <Link to={`/properties/${p.id}`} className={NAME_LINK}>{p.title}</Link>
                {(p.location || p.size) && <p className="text-xs text-muted">{[p.location, p.size].filter(Boolean).join(' · ')}</p>}
              </td>
              <td className={TD}>{propertyType(p.type).label}</td>
              <td className={`${TD} whitespace-nowrap`}>{formatDate(p.purchase_date) || '—'}</td>
              <td className={TD_NUM}>{formatMoney(p.total_price)}</td>
              <td className={`${TD_NUM} text-success`}>{formatMoney(p.totals.paid_total)}</td>
              <td className={`${TD_NUM} ${p.totals.pending_total > 0 ? 'text-warning' : ''}`}>{formatMoney(p.totals.pending_total)}</td>
              <td className={TD_NUM}>{p.totals.partners_count}</td>
              <td className={TD_STATUS}><StatusChip status={propertyStatus(p)} size="sm" /></td>
            </tr>
            {withPartners && (
              <tr>
                <td colSpan={8} className="px-3 pb-4">
                  <DetailTable
                    label={`Partners in ${p.title}`}
                    empty="No partners added yet."
                    head={['Partner', 'Phone']}
                    rows={p.partners.map((pt) => ({
                      key: pt.id,
                      cells: [<span key="n" className="font-medium">{pt.person.name}</span>, pt.person.phone || '—'],
                      amounts: pt,
                      status: pt.status,
                    }))}
                  />
                </td>
              </tr>
            )}
          </tbody>
        ))}
        <tfoot className="print:table-row-group">
          <tr className="font-semibold">
            <th scope="row" colSpan={3} className={`${TD} text-left`}>Total ({count})</th>
            <td className={TD_NUM}>{formatMoney(totals.price)}</td>
            <td className={`${TD_NUM} text-success`}>{formatMoney(totals.collected)}</td>
            <td className={`${TD_NUM} ${totals.due > 0 ? 'text-warning' : ''}`}>{formatMoney(totals.due)}</td>
            <td className={TD_NUM}>{totals.partners}</td>
            <td className={TD} />
          </tr>
        </tfoot>
      </TableFrame>

      <CardList>
        {rows.map((p) => (
          <Card key={p.id}>
            <Card.Content className="gap-3">
              <CardHead
                title={<Link to={`/properties/${p.id}`} className={NAME_LINK}>{p.title}</Link>}
                subtitle={[propertyType(p.type).label, p.location, formatDate(p.purchase_date)].filter(Boolean).join(' · ')}
                status={<StatusChip status={propertyStatus(p)} size="sm" />}
              />
              <dl className="flex flex-col gap-1.5 text-sm">
                <Line label="Price" value={formatMoney(p.total_price)} />
                <Line label="Collected" value={formatMoney(p.totals.paid_total)} tone="text-success" />
                <Line label="Still due" value={formatMoney(p.totals.pending_total)} tone={p.totals.pending_total > 0 ? 'text-warning' : ''} />
                <Line label="Partners" value={p.totals.partners_count} />
              </dl>
              {withPartners && (
                <DetailList
                  empty="No partners added yet."
                  items={p.partners.map((pt) => ({ key: pt.id, title: pt.person.name, subtitle: pt.person.phone, amounts: pt }))}
                />
              )}
            </Card.Content>
          </Card>
        ))}
      </CardList>
    </ReportLayout>
  )
}

/* ---------------------------- */
/* People report                */
/* ---------------------------- */

const PEOPLE_SHOW = [
  { value: 'all', label: 'All' },
  { value: 'left', label: 'Still has to pay' },
  { value: 'paid', label: 'Paid in full' },
]

const PEOPLE_DETAIL = [
  { value: 'totals', label: 'Totals only' },
  { value: 'details', label: 'With each property' },
]

function PeopleReport({ people, properties }) {
  const [show, setShow] = useState('all')
  const [detail, setDetail] = useState('totals')
  const [search, setSearch] = useState('')
  const query = useDeferredValue(search).trim().toLowerCase()

  const allRows = useMemo(() => buildPeopleRows(people, properties), [people, properties])
  const rows = useMemo(
    () =>
      allRows.filter(
        ({ person, left, status }) =>
          (show === 'all' || (show === 'left' ? left > 0 : status === 'paid')) &&
          (!query ||
            person.name.toLowerCase().includes(query) ||
            (person.phone ?? '').toLowerCase().includes(query) ||
            (person.cnic ?? '').includes(query)),
      ),
    [allRows, show, query],
  )
  const totals = peopleTotals(rows)
  const withProperties = detail === 'details'
  const count = `${rows.length} ${rows.length === 1 ? 'person' : 'people'}`

  const filterText = [`Show: ${PEOPLE_SHOW.find((o) => o.value === show).label}`, query && `Search: "${search.trim()}"`]
    .filter(Boolean)
    .join(' · ')

  function download() {
    const statusLabel = (status) => (status === 'none' ? 'No property' : PAYMENT_STATUS[status].label)
    const base = ({ person }) => [person.name, person.phone ?? '', person.cnic ?? '']
    const data = withProperties
      ? [
          ['Name', 'Phone', 'CNIC', 'Property', 'Type', 'Location', 'Total to pay', 'Paid', 'Left', 'Extra paid', 'Status'],
          ...rows.flatMap((row) =>
            row.items.length === 0
              ? [[...base(row), '', '', '', 0, 0, 0, 0, statusLabel('none')]]
              : row.items.map(({ property, partner }) => [
                  ...base(row),
                  property.title,
                  propertyType(property.type).label,
                  property.location ?? '',
                  partner.share_amount,
                  partner.paid_amount,
                  partner.remaining_amount,
                  partner.extra_amount,
                  statusLabel(partner.status),
                ]),
          ),
        ]
      : [
          ['Name', 'Phone', 'CNIC', 'Properties', 'Total to pay', 'Paid', 'Left', 'Extra paid', 'Status'],
          ...rows.map((row) => [...base(row), row.items.length, row.toPay, row.paid, row.left, row.extra, statusLabel(row.status)]),
          ['Total', '', '', '', totals.toPay, totals.paid, totals.left, '', ''],
        ]
    downloadCsv(`people-report-${todayISO()}.csv`, data)
  }

  return (
    <ReportLayout
      title="People report"
      count={count}
      filterText={filterText}
      onDownload={download}
      isEmpty={rows.length === 0}
      filters={
        <>
          <ChoiceGroup label="Show" value={show} onChange={setShow} options={PEOPLE_SHOW} />
          <ChoiceGroup label="Detail" value={detail} onChange={setDetail} options={PEOPLE_DETAIL} />
          <ReportSearch value={search} onChange={setSearch} placeholder="Name, phone or CNIC" />
        </>
      }
      stats={[
        { label: 'People', value: rows.length },
        { label: 'Total to pay', value: formatMoney(totals.toPay), hint: formatInWords(totals.toPay) },
        { label: 'Paid', value: formatMoney(totals.paid), hint: formatInWords(totals.paid), tone: 'success' },
        {
          label: 'Left to pay',
          value: formatMoney(totals.left),
          hint: formatInWords(totals.left) || 'Nothing left',
          tone: totals.left > 0 ? 'warning' : 'success',
        },
      ]}
    >
      <TableFrame>
        <thead>
          <tr className={HEAD_ROW}>
            <th scope="col" className={TH}>Name</th>
            <th scope="col" className={TH}>CNIC</th>
            <th scope="col" className={TH_NUM}>Properties</th>
            <th scope="col" className={TH_NUM}>Total to pay</th>
            <th scope="col" className={TH_NUM}>Paid</th>
            <th scope="col" className={TH_NUM}>Left</th>
            <th scope="col" className={TH}>Status</th>
          </tr>
        </thead>
        {rows.map((row) => (
          <tbody key={row.person.id} className="border-b border-separator">
            <tr>
              <td className={TD}>
                <Link to={`/people/${row.person.id}`} className={NAME_LINK}>{row.person.name}</Link>
                {row.person.phone && <p className="text-xs text-muted">{row.person.phone}</p>}
              </td>
              <td className={`${TD} whitespace-nowrap tabular-nums`}>{row.person.cnic || '—'}</td>
              <td className={TD_NUM}>{row.items.length}</td>
              <td className={TD_NUM}>{formatMoney(row.toPay)}</td>
              <td className={`${TD_NUM} text-success`}>{formatMoney(row.paid)}</td>
              <td className={`${TD_NUM} ${row.left > 0 ? 'text-warning' : ''}`}>
                {formatMoney(row.left)}
                {row.extra > 0 && <p className="text-xs text-success">+{formatMoney(row.extra)} extra</p>}
              </td>
              <td className={TD_STATUS}><PersonStatus status={row.status} /></td>
            </tr>
            {withProperties && (
              <tr>
                <td colSpan={7} className="px-3 pb-4">
                  <DetailTable
                    label={`Properties of ${row.person.name}`}
                    empty="Not a partner in any property."
                    head={['Property', 'Type']}
                    rows={row.items.map(({ property, partner }) => ({
                      key: partner.id,
                      cells: [<span key="t" className="font-medium">{property.title}</span>, propertyType(property.type).label],
                      amounts: partner,
                      status: partner.status,
                    }))}
                  />
                </td>
              </tr>
            )}
          </tbody>
        ))}
        <tfoot className="print:table-row-group">
          <tr className="font-semibold">
            <th scope="row" colSpan={3} className={`${TD} text-left`}>Total ({count})</th>
            <td className={TD_NUM}>{formatMoney(totals.toPay)}</td>
            <td className={`${TD_NUM} text-success`}>{formatMoney(totals.paid)}</td>
            <td className={`${TD_NUM} ${totals.left > 0 ? 'text-warning' : ''}`}>{formatMoney(totals.left)}</td>
            <td className={TD} />
          </tr>
        </tfoot>
      </TableFrame>

      <CardList>
        {rows.map((row) => (
          <Card key={row.person.id}>
            <Card.Content className="gap-3">
              <CardHead
                title={<Link to={`/people/${row.person.id}`} className={NAME_LINK}>{row.person.name}</Link>}
                subtitle={[row.person.phone, row.person.cnic].filter(Boolean).join(' · ')}
                status={<PersonStatus status={row.status} />}
              />
              <dl className="flex flex-col gap-1.5 text-sm">
                <Line label="Properties" value={row.items.length} />
                <Line label="Total to pay" value={formatMoney(row.toPay)} />
                <Line label="Paid" value={formatMoney(row.paid)} tone="text-success" />
                <Line label="Left" value={formatMoney(row.left)} tone={row.left > 0 ? 'text-warning' : ''} />
                {row.extra > 0 && <Line label="Extra paid" value={formatMoney(row.extra)} tone="text-success" />}
              </dl>
              {withProperties && (
                <DetailList
                  empty="Not a partner in any property."
                  items={row.items.map(({ property, partner }) => ({
                    key: partner.id,
                    title: property.title,
                    subtitle: propertyType(property.type).label,
                    amounts: partner,
                  }))}
                />
              )}
            </Card.Content>
          </Card>
        ))}
      </CardList>
    </ReportLayout>
  )
}

function PersonStatus({ status }) {
  if (status === 'none') {
    return (
      <Chip size="sm" variant="soft">
        No property
      </Chip>
    )
  }
  return <StatusChip status={status} size="sm" />
}

/* ---------------------------- */
/* Shared parts                 */
/* ---------------------------- */

const HEAD_ROW = 'border-b-2 border-separator text-left text-xs text-muted'
const TH = 'px-3 py-3 font-semibold whitespace-nowrap'
const TH_NUM = `${TH} text-right`
const TD = 'px-3 py-3 align-top'
const TD_NUM = `${TD} text-right tabular-nums whitespace-nowrap`
const TD_STATUS = `${TD} whitespace-nowrap`
const NAME_LINK = 'rounded font-semibold text-foreground underline-offset-4 outline-none hover:text-link hover:underline focus-visible:status-focused'

/**
 * Filters, the printed heading, the totals and the Print / Download buttons around a report.
 */
function ReportLayout({ title, count, filterText, filters, stats, onDownload, isEmpty, children }) {
  return (
    <div className="flex flex-col gap-5">
      <Card className="print:hidden">
        <Card.Content className="grid grid-cols-1 gap-5 page-md:grid-cols-2">{filters}</Card.Content>
      </Card>

      {/* Only on paper: what this report is and when it was made. */}
      <div className="hidden print:block">
        <p className="text-sm text-muted">Business Portal</p>
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-1 text-sm">
          Made on {formatDate(todayISO())} · {count} · {filterText}
        </p>
      </div>

      <div className="flex flex-col gap-3 page-sm:flex-row page-sm:items-center page-sm:justify-between print:hidden">
        <h2 className="text-lg font-semibold">
          {title} <span className="font-normal text-muted">· {count}</span>
        </h2>
        {/* Side by side, each half the width; on the smallest phones the second one moves to its own line. */}
        <div className="flex flex-wrap gap-3 *:grow page-sm:*:grow-0">
          <Button variant="outline" onPress={() => window.print()} isDisabled={isEmpty}>
            <Printer className="size-4" aria-hidden="true" />
            Print
          </Button>
          <Button variant="outline" onPress={onDownload} isDisabled={isEmpty}>
            <Download className="size-4" aria-hidden="true" />
            Download for Excel
          </Button>
        </div>
      </div>

      <Card className="print:shadow-none">
        <Card.Content className="@container">
          <div className="grid grid-cols-1 gap-4 @md:grid-cols-2 @3xl:grid-cols-4 print:grid-cols-4">
            {stats.map((stat) => (
              <Stat key={stat.label} {...stat} adapt="xs" />
            ))}
          </div>
        </Card.Content>
      </Card>

      {isEmpty ? <EmptyState icon={SearchX} title="Nothing matches" description="Choose other filters or clear the search." /> : children}
    </div>
  )
}

/** One-choice filter shown as a row of large buttons; the chosen one is filled and ticked. */
function ChoiceGroup({ label, value, onChange, options }) {
  return (
    <RadioGroup value={value} onChange={onChange} className="gap-2">
      <Label>{label}</Label>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <Radio key={option.value} value={option.value} className="group">
            <Radio.Content className="flex h-10 items-center gap-1.5 rounded-full border-2 border-field-border bg-surface px-4 text-sm font-medium text-foreground transition-colors group-data-selected:border-accent group-data-selected:bg-accent-soft group-data-selected:text-accent-soft-foreground group-data-focus-visible:ring-2 group-data-focus-visible:ring-focus group-data-focus-visible:ring-offset-2">
              <Radio.Control className="sr-only">
                <Radio.Indicator />
              </Radio.Control>
              <Check className="hidden size-4 group-data-selected:block" aria-hidden="true" />
              {option.label}
            </Radio.Content>
          </Radio>
        ))}
      </div>
    </RadioGroup>
  )
}

function ReportSearch({ value, onChange, placeholder }) {
  return (
    <SearchField value={value} onChange={onChange} className="gap-2 self-start">
      <Label>Search</Label>
      <SearchField.Group>
        <SearchField.SearchIcon />
        <SearchField.Input placeholder={placeholder} />
        <SearchField.ClearButton />
      </SearchField.Group>
    </SearchField>
  )
}

/**
 * On paper a long report runs over several pages: the column titles repeat at the top of
 * each page, and no single line is cut in half.
 */
function TableFrame({ children }) {
  return (
    <div className="hidden overflow-x-auto rounded-3xl bg-surface shadow-surface page-lg:block print:block print:overflow-visible print:rounded-none print:shadow-none">
      <table className="w-full border-collapse text-sm [&_tr]:break-inside-avoid">{children}</table>
    </div>
  )
}

/** The partners of a property, or the properties of a person, under its row in a table. */
function DetailTable({ label, empty, head, rows }) {
  if (rows.length === 0) return <p className="ms-6 text-sm text-muted">{empty}</p>

  return (
    <table className="ms-6 w-[calc(100%-1.5rem)] border-collapse rounded-xl bg-default/50 text-sm">
      <caption className="sr-only">{label}</caption>
      <thead>
        <tr className="text-left text-xs text-muted">
          {head.map((title) => (
            <th key={title} scope="col" className="px-3 py-2 font-semibold">{title}</th>
          ))}
          <th scope="col" className="px-3 py-2 text-right font-semibold">Total to pay</th>
          <th scope="col" className="px-3 py-2 text-right font-semibold">Paid</th>
          <th scope="col" className="px-3 py-2 text-right font-semibold">Left</th>
          <th scope="col" className="px-3 py-2 font-semibold">Status</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ key, cells, amounts, status }) => (
          <tr key={key} className="border-t border-separator">
            {cells.map((cell, index) => (
              <td key={index} className="px-3 py-2">{cell}</td>
            ))}
            <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">{formatMoney(amounts.share_amount)}</td>
            <td className="px-3 py-2 text-right text-success tabular-nums whitespace-nowrap">{formatMoney(amounts.paid_amount)}</td>
            <td className={`px-3 py-2 text-right tabular-nums whitespace-nowrap ${amounts.remaining_amount > 0 ? 'text-warning' : ''}`}>
              <LeftAmount amounts={amounts} />
            </td>
            <td className="px-3 py-2 whitespace-nowrap"><StatusChip status={status} size="sm" /></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function CardList({ children }) {
  return <div className="grid grid-cols-1 gap-4 page-md:grid-cols-2 page-lg:hidden print:hidden">{children}</div>
}

function CardHead({ title, subtitle, status }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-base wrap-break-word">{title}</p>
        {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
      </div>
      <div className="shrink-0">{status}</div>
    </div>
  )
}

/** Label on the left, amount on the right: one line of a report card. */
function Line({ label, value, tone = '' }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className={`text-right font-semibold tabular-nums ${tone}`}>{value}</dd>
    </div>
  )
}

/** The partners of a property, or the properties of a person, inside a report card. */
function DetailList({ empty, items }) {
  if (items.length === 0) return <p className="text-sm text-muted">{empty}</p>

  return (
    <ul className="divide-y divide-separator rounded-xl bg-default/50 px-3">
      {items.map(({ key, title, subtitle, amounts }) => (
        <li key={key} className="py-2.5 text-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium wrap-break-word">{title}</p>
              {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
            </div>
            <StatusChip status={amounts.status} size="sm" />
          </div>
          <p className="mt-1 text-muted tabular-nums">
            To pay {formatMoney(amounts.share_amount)} · Paid {formatMoney(amounts.paid_amount)} · Left <LeftAmount amounts={amounts} />
          </p>
        </li>
      ))}
    </ul>
  )
}

/** What is left to pay, or how much more than the amount was paid. */
function LeftAmount({ amounts }) {
  if (amounts.extra_amount > 0) return <span className="text-success">0 (+{formatMoney(amounts.extra_amount)} extra)</span>
  return formatMoney(amounts.remaining_amount)
}
