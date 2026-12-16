// Parts shared by the reports: the frame around a report, tables and cards.
import { Button, Card, Chip, Input, Label, SearchField, TextField } from '@heroui/react'
import { Download, Printer, SearchX } from 'lucide-react'
import ChoiceGroup from '../../components/ChoiceGroup'
import { EmptyState, ErrorState, LoadingState, Stat, StatusChip } from '../../components/ui'
import { formatDate, formatMoney, todayISO } from '../../lib/format'
import { PERIODS } from './reportData'

/**
 * Filters, the printed heading, the totals and the Print / Download buttons around a report.
 */
export function ReportLayout({ title, count, filterText, filters, stats, onDownload, isEmpty, children }) {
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

export function ReportSearch({ value, onChange, placeholder }) {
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
export function TableFrame({ children }) {
  return (
    <div className="hidden overflow-x-auto rounded-3xl bg-surface shadow-surface page-lg:block print:block print:overflow-visible print:rounded-none print:shadow-none">
      <table className="w-full border-collapse text-sm [&_tr]:break-inside-avoid">{children}</table>
    </div>
  )
}

/** The partners of a property, or the properties of a person, under its row in a table. */
export function DetailTable({ label, empty, head, rows }) {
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

export function CardList({ children }) {
  return <div className="grid grid-cols-1 gap-4 page-md:grid-cols-2 page-lg:hidden print:hidden">{children}</div>
}

export function CardHead({ title, subtitle, status }) {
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
export function Line({ label, value, tone = '' }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className={`text-right font-semibold tabular-nums ${tone}`}>{value}</dd>
    </div>
  )
}

/** The partners of a property, or the properties of a person, inside a report card. */
export function DetailList({ empty, items }) {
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
export function LeftAmount({ amounts }) {
  if (amounts.extra_amount > 0) return <span className="text-success">0 (+{formatMoney(amounts.extra_amount)} extra)</span>
  return formatMoney(amounts.remaining_amount)
}

export function PersonStatus({ status }) {
  if (status === 'none') {
    return (
      <Chip size="sm" variant="soft">
        No property
      </Chip>
    )
  }
  return <StatusChip status={status} size="sm" />
}

/** Shows a spinner or an error until every list the report needs has loaded. */
export function Loaded({ queries, children }) {
  if (queries.some((query) => query.isPending)) return <LoadingState />
  const failed = queries.find((query) => query.error)
  if (failed) return <ErrorState error={failed.error} onRetry={() => queries.forEach((query) => query.error && query.refetch())} />
  return children()
}

/** Choose a period: a month, a year, all time, or any two dates. */
export function PeriodFilter({ period }) {
  return (
    <div className="flex flex-col gap-3">
      <ChoiceGroup label="Period" value={period.period} onChange={period.setPeriod} options={PERIODS} />
      {period.period === 'dates' && (
        <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 page-md:max-w-md">
          <TextField type="date" value={period.from} onChange={period.setFrom}>
            <Label>From</Label>
            <Input />
          </TextField>
          <TextField type="date" value={period.to} onChange={period.setTo}>
            <Label>To</Label>
            <Input />
          </TextField>
        </div>
      )}
    </div>
  )
}
