import { Card } from '@heroui/react'
import { useDeferredValue, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ChoiceGroup from '../../components/ChoiceGroup'
import { StatusChip } from '../../components/ui'
import { PAYMENT_STATUS, PROPERTY_TYPES, propertyType } from '../../lib/constants'
import { formatDate, formatInWords, formatMoney, todayISO } from '../../lib/format'
import { useProperties } from '../../lib/queries'
import { CardHead, CardList, DetailList, DetailTable, Line, Loaded, ReportLayout, ReportSearch, TableFrame } from './ReportParts'
import { HEAD_ROW, NAME_LINK, TD, TD_NUM, TD_STATUS, TH, TH_NUM, downloadCsv, propertyStatus, propertyTotals, sortProperties } from './reportData'

const PROPERTY_SHOW = [
  { value: 'all', label: 'All' },
  { value: 'due', label: 'Money still due' },
  { value: 'paid', label: 'Fully paid' },
]

const PROPERTY_SOLD = [
  { value: 'all', label: 'All' },
  { value: 'not-sold', label: 'Not sold' },
  { value: 'sold', label: 'Sold' },
]

const PROPERTY_DETAIL = [
  { value: 'totals', label: 'Totals only' },
  { value: 'details', label: 'With each partner' },
]

export default function PropertiesReport() {
  const properties = useProperties()
  return <Loaded queries={[properties]}>{() => <Report properties={properties.data} />}</Loaded>
}

function Report({ properties }) {
  const [type, setType] = useState('all')
  const [show, setShow] = useState('all')
  const [sold, setSold] = useState('all')
  const [detail, setDetail] = useState('totals')
  const [search, setSearch] = useState('')
  const query = useDeferredValue(search).trim().toLowerCase()

  const rows = useMemo(
    () =>
      sortProperties(properties).filter(
        (p) =>
          (type === 'all' || p.type === type) &&
          (show === 'all' || (show === 'due' ? p.totals.pending_total > 0 : p.totals.pending_total <= 0)) &&
          (sold === 'all' || (sold === 'sold') === Boolean(p.sale)) &&
          (!query || p.title.toLowerCase().includes(query) || (p.location ?? '').toLowerCase().includes(query)),
      ),
    [properties, type, show, sold, query],
  )
  const totals = propertyTotals(rows)
  const withPartners = detail === 'details'
  const count = `${rows.length} ${rows.length === 1 ? 'property' : 'properties'}`

  const filterText = [
    `Type: ${type === 'all' ? 'All' : propertyType(type).plural}`,
    `Show: ${PROPERTY_SHOW.find((o) => o.value === show).label}`,
    sold !== 'all' && PROPERTY_SOLD.find((o) => o.value === sold).label,
    query && `Search: "${search.trim()}"`,
  ]
    .filter(Boolean)
    .join(' · ')

  function download() {
    const head = ['Property', 'Type', 'Location', 'Size', 'Bought', 'Price', 'Collected', 'Still due', 'Status', 'Sold on', 'Sold for']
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
      p.sale?.sold_on ?? '',
      p.sale?.sale_price ?? '',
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
          ['Total', '', '', '', '', totals.price, totals.collected, totals.due, '', '', '', totals.partners],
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
          <ChoiceGroup label="Sold?" value={sold} onChange={setSold} options={PROPERTY_SOLD} />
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
            <th scope="col" className={TH_NUM}>Sold for</th>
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
              <td className={TD_NUM}>
                {p.sale ? (
                  <Link to={`/sales/${p.sale.id}`} className={NAME_LINK}>{formatMoney(p.sale.sale_price)}</Link>
                ) : (
                  <span className="text-muted">Not sold</span>
                )}
                {p.sale && <p className="text-xs text-muted">{formatDate(p.sale.sold_on)}</p>}
              </td>
            </tr>
            {withPartners && (
              <tr>
                <td colSpan={9} className="px-3 pb-4">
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
            <td className={TD} colSpan={2} />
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
                {p.sale && <Line label={`Sold ${formatDate(p.sale.sold_on)}`} value={formatMoney(p.sale.sale_price)} />}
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
