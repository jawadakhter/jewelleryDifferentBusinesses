// Rows for the reports, built from the property and people lists the app already loads.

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
 * One row per person, A to Z, with every property they are a partner in. People who are
 * in no property are included with zeros (status "none").
 */
export function buildPeopleRows(people, properties) {
  const rows = new Map(people.map((person) => [person.id, { person, items: [] }]))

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

      return { person, items: items.sort(byText((i) => i.property.title)), toPay, paid, left, extra, status }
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
  }
}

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
