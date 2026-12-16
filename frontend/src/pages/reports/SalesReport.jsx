import { Card } from '@heroui/react'
import { useDeferredValue, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ChoiceGroup from '../../components/ChoiceGroup'
import { formatDate, formatInWords, formatMoney, profitOrLoss, todayISO } from '../../lib/format'
import { useSales } from '../../lib/queries'
import { saleMatches } from '../sales/saleMath'
import { CardHead, CardList, Line, Loaded, PeriodFilter, ReportLayout, ReportSearch, TableFrame } from './ReportParts'
import { HEAD_ROW, NAME_LINK, TD, TD_NUM, TH, TH_NUM, downloadCsv, inPeriod, saleTotals, usePeriod } from './reportData'

const WHOSE = [
  { value: 'all', label: 'All' },
  { value: 'own', label: 'Our properties' },
  { value: 'other', label: 'Someone else’s' },
]

const DETAIL = [
  { value: 'totals', label: 'Totals only' },
  { value: 'details', label: 'With each partner' },
]

export default function SalesReport() {
  const sales = useSales()
  return <Loaded queries={[sales]}>{() => <Report sales={sales.data} />}</Loaded>
}

/** "Profit Rs 2,300,000" / "Loss Rs 400,000" / "—" for someone else's property. */
function ProfitCell({ amount }) {
  if (amount == null) return <span className="text-muted">—</span>
  const result = profitOrLoss(amount)
  const tone = { success: 'text-success', danger: 'text-danger', default: '' }[result.tone]
  return (
    <span className={tone}>
      {amount !== 0 && `${result.sign} `}
      {result.value}
    </span>
  )
}

function Report({ sales }) {
  const period = usePeriod()
  const [whose, setWhose] = useState('all')
  const [detail, setDetail] = useState('totals')
  const [search, setSearch] = useState('')
  const query = useDeferredValue(search).trim().toLowerCase()

  const { from, to } = period.range
  const rows = useMemo(
    () => sales.filter((s) => inPeriod(s.sold_on, { from, to }) && (whose === 'all' || s.kind === whose) && saleMatches(s, query)),
    [sales, from, to, whose, query],
  )
  const totals = saleTotals(rows)
  const profit = profitOrLoss(totals.profit)
  const withPartners = detail === 'details'
  const count = `${rows.length} ${rows.length === 1 ? 'sale' : 'sales'}`

  const filterText = [
    `Period: ${period.text}`,
    whose !== 'all' && WHOSE.find((o) => o.value === whose).label,
    query && `Search: "${search.trim()}"`,
  ]
    .filter(Boolean)
    .join(' · ')

  function download() {
    const head = [
      'Property', 'Type', 'Location', 'Whose', 'Owner', 'Sold on', 'Buyer', 'Buyer phone', 'Bought for', 'Sold for',
      'Commission from seller', 'Commission from buyer', 'Other costs', "Owners' money", 'Profit or loss', 'You earn',
      'Received from buyer', 'Still to receive', 'Given back to partners', 'Still to give',
    ]
    const base = (s) => [
      s.property.title,
      s.property.type_label ?? '',
      s.property.location ?? '',
      s.kind === 'own' ? 'Ours' : "Someone else's",
      s.owner?.name ?? '',
      s.sold_on,
      s.buyer.name,
      s.buyer.phone ?? '',
      s.summary.purchase_price ?? '',
      s.sale_price,
      s.seller_commission,
      s.buyer_commission,
      s.costs,
      s.summary.owners_money,
      s.summary.profit ?? '',
      s.summary.your_earning,
      s.summary.received ?? '',
      s.summary.to_receive ?? '',
      s.summary.given_back,
      s.summary.left_to_give,
    ]
    const data = withPartners
      ? [
          [...head, 'Partner', 'Phone', 'Had paid', 'Profit or loss', 'Gets back', 'Given back', 'Still to give partner'],
          ...rows.flatMap((s) =>
            s.partners.length === 0
              ? [base(s)]
              : s.partners.map((line) => [
                  ...base(s),
                  line.person.name,
                  line.person.phone ?? '',
                  line.paid,
                  line.profit,
                  line.gets_back,
                  line.given_back,
                  line.left_to_give,
                ]),
          ),
        ]
      : [
          head,
          ...rows.map(base),
          ['Total', '', '', '', '', '', '', '', totals.bought, totals.sold, '', '', '', '', totals.profit, totals.earning, '', totals.toReceive, '', totals.leftToGive],
        ]
    downloadCsv(`sales-report-${todayISO()}.csv`, data)
  }

  return (
    <ReportLayout
      title="Sales report"
      count={count}
      filterText={filterText}
      onDownload={download}
      isEmpty={rows.length === 0}
      filters={
        <>
          <PeriodFilter period={period} />
          <ChoiceGroup label="Whose property" value={whose} onChange={setWhose} options={WHOSE} />
          <ChoiceGroup label="Detail" value={detail} onChange={setDetail} options={DETAIL} />
          <ReportSearch value={search} onChange={setSearch} placeholder="Property, buyer or owner" />
        </>
      }
      stats={[
        { label: 'Sold for', value: formatMoney(totals.sold), hint: formatInWords(totals.sold) },
        { label: profit.label, value: profit.value, hint: 'On our own properties', tone: profit.tone },
        { label: 'Your commission', value: formatMoney(totals.commission), hint: formatInWords(totals.commission), tone: 'accent' },
        {
          label: 'Still to give partners',
          value: formatMoney(totals.leftToGive),
          hint: totals.leftToGive > 0 ? formatInWords(totals.leftToGive) : 'Everyone has got their money',
          tone: totals.leftToGive > 0 ? 'warning' : 'success',
        },
      ]}
    >
      <TableFrame>
        <thead>
          <tr className={HEAD_ROW}>
            <th scope="col" className={TH}>Property</th>
            <th scope="col" className={TH}>Sold on</th>
            <th scope="col" className={TH}>Buyer</th>
            <th scope="col" className={TH_NUM}>Bought for</th>
            <th scope="col" className={TH_NUM}>Sold for</th>
            <th scope="col" className={TH_NUM}>Commission</th>
            <th scope="col" className={TH_NUM}>Profit or loss</th>
            <th scope="col" className={TH_NUM}>Still to give</th>
          </tr>
        </thead>
        {rows.map((s) => (
          <tbody key={s.id} className="border-b border-separator">
            <tr>
              <td className={TD}>
                <Link to={`/sales/${s.id}`} className={NAME_LINK}>{s.property.title}</Link>
                <p className="text-xs text-muted">
                  {s.kind === 'own' ? [s.property.type_label, s.property.location].filter(Boolean).join(' · ') : `Someone else’s · Owner ${s.owner.name}`}
                </p>
              </td>
              <td className={`${TD} whitespace-nowrap`}>{formatDate(s.sold_on)}</td>
              <td className={TD}>
                {s.buyer.name}
                {s.buyer.phone && <p className="text-xs text-muted">{s.buyer.phone}</p>}
              </td>
              <td className={TD_NUM}>{s.summary.purchase_price == null ? <span className="text-muted">—</span> : formatMoney(s.summary.purchase_price)}</td>
              <td className={TD_NUM}>{formatMoney(s.sale_price)}</td>
              <td className={`${TD_NUM} text-accent`}>{formatMoney(s.summary.commission_total)}</td>
              <td className={TD_NUM}><ProfitCell amount={s.summary.profit} /></td>
              <td className={`${TD_NUM} ${s.summary.left_to_give > 0 ? 'text-warning' : ''}`}>
                {s.kind === 'own' ? formatMoney(s.summary.left_to_give) : <span className="text-muted">—</span>}
                {s.summary.to_receive > 0 && <p className="text-xs text-warning">Buyer owes {formatMoney(s.summary.to_receive)}</p>}
              </td>
            </tr>
            {withPartners && (
              <tr>
                <td colSpan={8} className="px-3 pb-4">
                  <SalePartners sale={s} />
                </td>
              </tr>
            )}
          </tbody>
        ))}
        <tfoot className="print:table-row-group">
          <tr className="font-semibold">
            <th scope="row" colSpan={3} className={`${TD} text-left`}>Total ({count})</th>
            <td className={TD_NUM}>{formatMoney(totals.bought)}</td>
            <td className={TD_NUM}>{formatMoney(totals.sold)}</td>
            <td className={`${TD_NUM} text-accent`}>{formatMoney(totals.commission)}</td>
            <td className={TD_NUM}><ProfitCell amount={totals.profit} /></td>
            <td className={`${TD_NUM} ${totals.leftToGive > 0 ? 'text-warning' : ''}`}>{formatMoney(totals.leftToGive)}</td>
          </tr>
        </tfoot>
      </TableFrame>

      <CardList>
        {rows.map((s) => (
          <Card key={s.id}>
            <Card.Content className="gap-3">
              <CardHead
                title={<Link to={`/sales/${s.id}`} className={NAME_LINK}>{s.property.title}</Link>}
                subtitle={`Sold ${formatDate(s.sold_on)} to ${s.buyer.name}`}
              />
              <dl className="flex flex-col gap-1.5 text-sm">
                {s.kind === 'own' ? <Line label="Bought for" value={formatMoney(s.summary.purchase_price)} /> : <Line label="Owner" value={s.owner.name} />}
                <Line label="Sold for" value={formatMoney(s.sale_price)} />
                <Line label="Your commission" value={formatMoney(s.summary.commission_total)} tone="text-accent" />
                {s.kind === 'own' && <Line label={profitOrLoss(s.summary.profit).label} value={profitOrLoss(s.summary.profit).value} tone={s.summary.profit < 0 ? 'text-danger' : 'text-success'} />}
                {s.summary.left_to_give > 0 && <Line label="Still to give partners" value={formatMoney(s.summary.left_to_give)} tone="text-warning" />}
                {s.summary.to_receive > 0 && <Line label="Buyer still to pay" value={formatMoney(s.summary.to_receive)} tone="text-warning" />}
              </dl>
              {withPartners && <SalePartnerList sale={s} />}
            </Card.Content>
          </Card>
        ))}
      </CardList>
    </ReportLayout>
  )
}

function noPartnersText(sale) {
  if (sale.kind === 'other') return `Someone else’s property: the owner, ${sale.owner.name}, got ${formatMoney(sale.summary.owners_money)}.`
  return 'No partners: all of it is yours.'
}

/** The partners of a sold property, under its row in the table. */
function SalePartners({ sale }) {
  if (sale.partners.length === 0) return <p className="ms-6 text-sm text-muted">{noPartnersText(sale)}</p>

  const th = 'px-3 py-2 font-semibold'
  const td = 'px-3 py-2 text-right tabular-nums whitespace-nowrap'
  return (
    <table className="ms-6 w-[calc(100%-1.5rem)] border-collapse rounded-xl bg-default/50 text-sm">
      <caption className="sr-only">Partners of {sale.property.title}</caption>
      <thead>
        <tr className="text-left text-xs text-muted">
          <th scope="col" className={th}>Partner</th>
          <th scope="col" className={`${th} text-right`}>Had paid</th>
          <th scope="col" className={`${th} text-right`}>Profit or loss</th>
          <th scope="col" className={`${th} text-right`}>Gets back</th>
          <th scope="col" className={`${th} text-right`}>Given back</th>
          <th scope="col" className={`${th} text-right`}>Still to give</th>
        </tr>
      </thead>
      <tbody>
        {sale.partners.map((line) => (
          <tr key={line.partner_id} className="border-t border-separator">
            <td className="px-3 py-2 font-medium">{line.person.name}</td>
            <td className={td}>{formatMoney(line.paid)}</td>
            <td className={td}><ProfitCell amount={line.profit} /></td>
            <td className={td}>{line.gets_back < 0 ? <span className="text-danger">Owes {formatMoney(-line.gets_back)}</span> : formatMoney(line.gets_back)}</td>
            <td className={`${td} text-success`}>{formatMoney(line.given_back)}</td>
            <td className={`${td} ${line.left_to_give > 0 ? 'text-warning' : ''}`}>{formatMoney(line.left_to_give)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** The partners of a sold property, inside a report card. */
function SalePartnerList({ sale }) {
  if (sale.partners.length === 0) return <p className="text-sm text-muted">{noPartnersText(sale)}</p>

  return (
    <ul className="divide-y divide-separator rounded-xl bg-default/50 px-3">
      {sale.partners.map((line) => (
        <li key={line.partner_id} className="py-2.5 text-sm">
          <p className="font-medium wrap-break-word">{line.person.name}</p>
          <p className="mt-1 text-muted tabular-nums">
            Paid {formatMoney(line.paid)} · {profitOrLoss(line.profit).label} {formatMoney(Math.abs(line.profit))} · Gets back{' '}
            {formatMoney(Math.max(line.gets_back, 0))} · Still to give {formatMoney(line.left_to_give)}
          </p>
        </li>
      ))}
    </ul>
  )
}
