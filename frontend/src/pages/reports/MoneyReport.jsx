import { Card, Chip } from '@heroui/react'
import { useDeferredValue, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ChoiceGroup from '../../components/ChoiceGroup'
import { formatDate, formatInWords, formatMoney, todayISO } from '../../lib/format'
import { useCashbook } from '../../lib/queries'
import { CardHead, CardList, Line, Loaded, PeriodFilter, ReportLayout, ReportSearch, TableFrame } from './ReportParts'
import { HEAD_ROW, NAME_LINK, TD, TD_NUM, TH, TH_NUM, downloadCsv, inPeriod, usePeriod } from './reportData'

/** What each kind of entry is, in plain words. */
const KINDS = {
  payment: { label: 'Partner paid', color: 'success' },
  receipt: { label: 'From buyer', color: 'success' },
  payout: { label: 'Given back to partner', color: 'warning' },
}

const SHOW = [
  { value: 'all', label: 'All' },
  { value: 'in', label: 'Money in' },
  { value: 'out', label: 'Money out' },
]

export default function MoneyReport() {
  const cashbook = useCashbook()
  return <Loaded queries={[cashbook]}>{() => <Report entries={cashbook.data} />}</Loaded>
}

/** Where an entry belongs: its sale, or else its property. */
function entryLink(entry) {
  if (entry.sale_id) return `/sales/${entry.sale_id}`
  if (entry.property_id) return `/properties/${entry.property_id}`
  return null
}

function Report({ entries }) {
  const period = usePeriod()
  const [show, setShow] = useState('all')
  const [search, setSearch] = useState('')
  const query = useDeferredValue(search).trim().toLowerCase()
  const { from, to } = period.range

  const rows = useMemo(
    () =>
      entries.filter(
        (e) =>
          inPeriod(e.date, { from, to }) &&
          (show === 'all' || e.direction === show) &&
          (!query || [e.name, e.property_title, e.note].some((text) => (text ?? '').toLowerCase().includes(query))),
      ),
    [entries, from, to, show, query],
  )
  const moneyIn = rows.filter((e) => e.direction === 'in').reduce((sum, e) => sum + e.amount, 0)
  const moneyOut = rows.filter((e) => e.direction === 'out').reduce((sum, e) => sum + e.amount, 0)
  const difference = moneyIn - moneyOut
  const count = `${rows.length} ${rows.length === 1 ? 'entry' : 'entries'}`

  const filterText = [`Period: ${period.text}`, show !== 'all' && SHOW.find((o) => o.value === show).label, query && `Search: "${search.trim()}"`]
    .filter(Boolean)
    .join(' · ')

  function download() {
    downloadCsv(`money-in-and-out-${todayISO()}.csv`, [
      ['Date', 'Name', 'Property', 'What', 'Note', 'Money in', 'Money out'],
      ...rows.map((e) => [
        e.date,
        e.name,
        e.property_title,
        KINDS[e.kind].label,
        e.note ?? '',
        e.direction === 'in' ? e.amount : '',
        e.direction === 'out' ? e.amount : '',
      ]),
      ['Total', '', '', '', '', moneyIn, moneyOut],
    ])
  }

  return (
    <ReportLayout
      title="Money in and out"
      count={count}
      filterText={filterText}
      onDownload={download}
      isEmpty={rows.length === 0}
      filters={
        <>
          <PeriodFilter period={period} />
          <ChoiceGroup label="Show" value={show} onChange={setShow} options={SHOW} />
          <ReportSearch value={search} onChange={setSearch} placeholder="Name, property or note" />
        </>
      }
      stats={[
        { label: 'Money in', value: formatMoney(moneyIn), hint: 'Partners and buyers paid', tone: 'success' },
        { label: 'Money out', value: formatMoney(moneyOut), hint: 'Given back to partners', tone: 'warning' },
        {
          label: difference < 0 ? 'More went out' : 'Left with you',
          value: formatMoney(Math.abs(difference)),
          hint: formatInWords(Math.abs(difference)) || 'Nothing',
          tone: difference < 0 ? 'danger' : 'default',
        },
        { label: 'Entries', value: rows.length },
      ]}
    >
      <TableFrame>
        <thead>
          <tr className={HEAD_ROW}>
            <th scope="col" className={TH}>Date</th>
            <th scope="col" className={TH}>Name</th>
            <th scope="col" className={TH}>Property</th>
            <th scope="col" className={TH}>What</th>
            <th scope="col" className={TH_NUM}>Money in</th>
            <th scope="col" className={TH_NUM}>Money out</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => {
            const link = entryLink(e)
            return (
              <tr key={e.key} className="border-b border-separator">
                <td className={`${TD} whitespace-nowrap`}>{formatDate(e.date)}</td>
                <td className={TD}>
                  {e.person_id ? <Link to={`/people/${e.person_id}`} className={NAME_LINK}>{e.name}</Link> : <span className="font-semibold">{e.name}</span>}
                </td>
                <td className={TD}>
                  {link ? <Link to={link} className={NAME_LINK}>{e.property_title}</Link> : e.property_title}
                  {e.note && <p className="text-xs text-muted">{e.note}</p>}
                </td>
                <td className={`${TD} whitespace-nowrap`}>
                  <Chip size="sm" variant="soft" color={KINDS[e.kind].color}>{KINDS[e.kind].label}</Chip>
                </td>
                <td className={`${TD_NUM} text-success`}>{e.direction === 'in' ? formatMoney(e.amount) : ''}</td>
                <td className={`${TD_NUM} text-warning`}>{e.direction === 'out' ? formatMoney(e.amount) : ''}</td>
              </tr>
            )
          })}
        </tbody>
        <tfoot className="print:table-row-group">
          <tr className="font-semibold">
            <th scope="row" colSpan={4} className={`${TD} text-left`}>Total ({count})</th>
            <td className={`${TD_NUM} text-success`}>{formatMoney(moneyIn)}</td>
            <td className={`${TD_NUM} text-warning`}>{formatMoney(moneyOut)}</td>
          </tr>
        </tfoot>
      </TableFrame>

      <CardList>
        {rows.map((e) => {
          const link = entryLink(e)
          return (
            <Card key={e.key}>
              <Card.Content className="gap-2">
                <CardHead
                  title={<span className="font-semibold">{e.name}</span>}
                  subtitle={`${formatDate(e.date)}${e.note ? ` · ${e.note}` : ''}`}
                  status={<Chip size="sm" variant="soft" color={KINDS[e.kind].color}>{KINDS[e.kind].label}</Chip>}
                />
                <dl className="flex flex-col gap-1.5 text-sm">
                  <Line label="Property" value={link ? <Link to={link} className={NAME_LINK}>{e.property_title}</Link> : e.property_title} />
                  <Line
                    label={e.direction === 'in' ? 'Money in' : 'Money out'}
                    value={formatMoney(e.amount)}
                    tone={e.direction === 'in' ? 'text-success' : 'text-warning'}
                  />
                </dl>
              </Card.Content>
            </Card>
          )
        })}
      </CardList>
    </ReportLayout>
  )
}
