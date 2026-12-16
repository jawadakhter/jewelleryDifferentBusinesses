// Rows for the reports, built from the lists the app already loads.
import { useState } from 'react'
import { formatDate, todayISO } from '../../lib/format'

const sum = (items, pick) => items.reduce((total, item) => total + (pick(item) ?? 0), 0)
const byText = (pick) => (a, b) => pick(a).localeCompare(pick(b), 'en', { numeric: true, sensitivity: 'base' })

/** Payment state of a whole property: paid (nothing due), partial or unpaid. */
export function propertyStatus(property) {
  if (property.totals.pending_total <= 0) return 'paid'
  return property.totals.paid_total > 0 ? 'partial' : 'unpaid'
}

/** Properties A to Z. */
export function sortProperties(properties) {
  return [...properties].sort(byText((p) => p.title))
}

/**
 * One row per person, A to Z, with every property they are a partner in, and what they
 * get back from properties that were sold. People who are in no property are included
 * with zeros (status "none").
 */
export function buildPeopleRows(people, properties, sales = []) {
  const rows = new Map(people.map((person) => [person.id, { person, items: [] }]))
  const back = new Map()
  for (const sale of sales) {
    for (const line of sale.partners) {
      const sum = back.get(line.person_id) ?? { getsBack: 0, givenBack: 0, leftToGive: 0 }
      sum.getsBack += Math.max(line.gets_back, 0)
      sum.givenBack += line.given_back
      sum.leftToGive += line.left_to_give
      back.set(line.person_id, sum)
    }
  }

  for (const property of properties) {
    for (const partner of property.partners ?? []) {
      if (!rows.has(partner.person_id)) rows.set(partner.person_id, { person: partner.person, items: [] })
      rows.get(partner.person_id).items.push({ property, partner })
    }
  }

  return [...rows.values()]
    .map(({ person, items }) => {
      const toPay = sum(items, (i) => i.partner.share_amount)
      const paid = sum(items, (i) => i.partner.paid_amount)
      const left = sum(items, (i) => i.partner.remaining_amount)
      const extra = sum(items, (i) => i.partner.extra_amount)
      let status = 'partial'
      if (items.length === 0) status = 'none'
      else if (left === 0) status = 'paid'
      else if (paid === 0) status = 'unpaid'

      const fromSales = back.get(person.id) ?? { getsBack: 0, givenBack: 0, leftToGive: 0 }
      return { person, items: items.sort(byText((i) => i.property.title)), toPay, paid, left, extra, status, ...fromSales }
    })
    .sort(byText((row) => row.person.name))
}

export function propertyTotals(rows) {
  return {
    price: sum(rows, (p) => p.total_price),
    collected: sum(rows, (p) => p.totals.paid_total),
    due: sum(rows, (p) => p.totals.pending_total),
    partners: sum(rows, (p) => p.totals.partners_count),
  }
}

export function peopleTotals(rows) {
  return {
    toPay: sum(rows, (r) => r.toPay),
    paid: sum(rows, (r) => r.paid),
    left: sum(rows, (r) => r.left),
    getsBack: sum(rows, (r) => r.getsBack),
    leftToGive: sum(rows, (r) => r.leftToGive),
  }
}

export function saleTotals(sales) {
  return {
    sold: sum(sales, (s) => s.sale_price),
    bought: sum(sales, (s) => s.summary.purchase_price),
    profit: sum(sales, (s) => s.summary.profit),
    commission: sum(sales, (s) => s.summary.commission_total),
    earning: sum(sales, (s) => s.summary.your_earning),
    leftToGive: sum(sales, (s) => s.summary.left_to_give),
    toReceive: sum(sales, (s) => s.summary.to_receive),
  }
}

/* Periods for the Sales and Money reports. */

export const PERIODS = [
  { value: 'all', label: 'All time' },
  { value: 'this-month', label: 'This month' },
  { value: 'last-month', label: 'Last month' },
  { value: 'this-year', label: 'This year' },
  { value: 'last-year', label: 'Last year' },
  { value: 'dates', label: 'Choose dates' },
]

const pad = (n) => String(n).padStart(2, '0')
const dayOf = (year, month, day) => `${year}-${pad(month)}-${pad(day)}`
const lastDayOf = (year, month) => new Date(year, month, 0).getDate()

/** First and last day ("YYYY-MM-DD") of a period; null means no limit on that side. */
export function periodRange(period, from, to, today = todayISO()) {
  const [year, month] = today.split('-').map(Number)
  switch (period) {
    case 'this-month':
      return { from: dayOf(year, month, 1), to: dayOf(year, month, lastDayOf(year, month)) }
    case 'last-month': {
      const y = month === 1 ? year - 1 : year
      const m = month === 1 ? 12 : month - 1
      return { from: dayOf(y, m, 1), to: dayOf(y, m, lastDayOf(y, m)) }
    }
    case 'this-year':
      return { from: dayOf(year, 1, 1), to: dayOf(year, 12, 31) }
    case 'last-year':
      return { from: dayOf(year - 1, 1, 1), to: dayOf(year - 1, 12, 31) }
    case 'dates':
      return { from: from || null, to: to || null }
    default:
      return { from: null, to: null }
  }
}

export const inPeriod = (date, range) => (!range.from || date >= range.from) && (!range.to || date <= range.to)

/** The period filter's state, its dates and its words for the printed report. */
export function usePeriod() {
  const [period, setPeriod] = useState('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const range = periodRange(period, from, to)

  let text = PERIODS.find((p) => p.value === period).label
  if (period !== 'all') {
    if (range.from && range.to) text = `${formatDate(range.from)} to ${formatDate(range.to)}`
    else if (range.from) text = `From ${formatDate(range.from)}`
    else if (range.to) text = `Up to ${formatDate(range.to)}`
    else text = 'All time'
  }

  return { period, setPeriod, from, setFrom, to, setTo, range, text }
}

/* Table styles shared by the reports. */

export const HEAD_ROW = 'border-b-2 border-separator text-left text-xs text-muted'
export const TH = 'px-3 py-3 font-semibold whitespace-nowrap'
export const TH_NUM = `${TH} text-right`
export const TD = 'px-3 py-3 align-top'
export const TD_NUM = `${TD} text-right tabular-nums whitespace-nowrap`
export const TD_STATUS = `${TD} whitespace-nowrap`
export const NAME_LINK =
  'rounded font-semibold text-foreground underline-offset-4 outline-none hover:text-link hover:underline focus-visible:status-focused'

/**
 * Save rows as a CSV file that Excel opens directly. Numbers stay plain numbers, so they
 * can be added up in Excel. Text that Excel would read as a formula (=, +, -, @) is
 * marked as text.
 */
export function downloadCsv(fileName, rows) {
  const cell = (value) => {
    if (typeof value === 'number') return String(value)
    let text = String(value ?? '')
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  // The byte order mark tells Excel the file is UTF-8, so names in any script show correctly.
  const csv = '﻿' + rows.map((row) => row.map(cell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
