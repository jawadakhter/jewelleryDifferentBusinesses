import { Card } from '@heroui/react'
import { useDeferredValue, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ChoiceGroup from '../../components/ChoiceGroup'
import { PAYMENT_STATUS, propertyType } from '../../lib/constants'
import { formatInWords, formatMoney, todayISO } from '../../lib/format'
import { usePeople, useProperties, useSales } from '../../lib/queries'
import { CardHead, CardList, DetailList, DetailTable, Line, Loaded, PersonStatus, ReportLayout, ReportSearch, TableFrame } from './ReportParts'
import { HEAD_ROW, NAME_LINK, TD, TD_NUM, TD_STATUS, TH, TH_NUM, buildPeopleRows, downloadCsv, peopleTotals } from './reportData'

const PEOPLE_SHOW = [
  { value: 'all', label: 'All' },
  { value: 'left', label: 'Still has to pay' },
  { value: 'paid', label: 'Paid in full' },
  { value: 'back', label: 'To get money back from a sale' },
]

const PEOPLE_DETAIL = [
  { value: 'totals', label: 'Totals only' },
  { value: 'details', label: 'With each property' },
]

export default function PeopleReport() {
  const people = usePeople()
  const properties = useProperties()
  const sales = useSales()
  return (
    <Loaded queries={[people, properties, sales]}>
      {() => <Report people={people.data} properties={properties.data} sales={sales.data} />}
    </Loaded>
  )
}

function Report({ people, properties, sales }) {
  const [show, setShow] = useState('all')
  const [detail, setDetail] = useState('totals')
  const [search, setSearch] = useState('')
  const query = useDeferredValue(search).trim().toLowerCase()

  const allRows = useMemo(() => buildPeopleRows(people, properties, sales), [people, properties, sales])
  const anySales = sales.some((sale) => sale.partners.length > 0)
  const rows = useMemo(
    () =>
      allRows.filter(
        ({ person, left, status, leftToGive }) =>
          (show === 'all' || (show === 'left' && left > 0) || (show === 'paid' && status === 'paid') || (show === 'back' && leftToGive > 0)) &&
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
          ['Name', 'Phone', 'CNIC', 'Properties', 'Total to pay', 'Paid', 'Left', 'Extra paid', 'Status', 'Gets back from sales', 'Given back', 'Still to give'],
          ...rows.map((row) => [
            ...base(row),
            row.items.length,
            row.toPay,
            row.paid,
            row.left,
            row.extra,
            statusLabel(row.status),
            row.getsBack,
            row.givenBack,
            row.leftToGive,
          ]),
          ['Total', '', '', '', totals.toPay, totals.paid, totals.left, '', '', totals.getsBack, '', totals.leftToGive],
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
            {anySales && <th scope="col" className={TH_NUM}>Back from sales</th>}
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
              {anySales && (
                <td className={TD_NUM}>
                  {row.getsBack > 0 ? formatMoney(row.getsBack) : '—'}
                  {row.leftToGive > 0 && <p className="text-xs text-warning">{formatMoney(row.leftToGive)} still to give</p>}
                </td>
              )}
            </tr>
            {withProperties && (
              <tr>
                <td colSpan={anySales ? 8 : 7} className="px-3 pb-4">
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
            {anySales && <td className={TD_NUM}>{formatMoney(totals.getsBack)}</td>}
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
                {row.getsBack > 0 && <Line label="Gets back from sales" value={formatMoney(row.getsBack)} />}
                {row.leftToGive > 0 && <Line label="Still to give them" value={formatMoney(row.leftToGive)} tone="text-warning" />}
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
