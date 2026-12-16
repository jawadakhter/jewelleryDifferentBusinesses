const rupees = new Intl.NumberFormat('en-PK', {
  style: 'currency',
  currency: 'PKR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const plainNumber = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 })
const upToTwoDecimals = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 2 })

/** 1500000 -> "Rs 1,500,000" */
export function formatMoney(amount) {
  return rupees.format(amount ?? 0)
}

/** 1500000 -> "1,500,000" */
export function formatNumber(amount) {
  return plainNumber.format(amount ?? 0)
}

// 2.5 -> "2.5", 100003.25 -> "100,003.25"
function trim(value) {
  return upToTwoDecimals.format(value)
}

/** 1500000 -> "15 lakh", 25000000 -> "2.5 crore". Helps avoid counting zeros. */
export function formatInWords(amount) {
  if (!amount) return ''
  if (amount >= 10_000_000) return `${trim(amount / 10_000_000)} crore`
  if (amount >= 100_000) return `${trim(amount / 100_000)} lakh`
  if (amount >= 1_000) return `${trim(amount / 1_000)} thousand`
  return formatNumber(amount)
}

const DAY_FORMAT = { day: 'numeric', month: 'short', year: 'numeric' }

/**
 * "2026-03-15" -> "15 Mar 2026". A plain date is shown as that day. A moment in time
 * ("2026-03-15T21:30:00Z", as the server sends created_at) is shown as the day it was in
 * Karachi, where the portal is used: 21:30 in London is already the next day there.
 */
export function formatDate(value) {
  if (!value) return ''
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number)
    return new Date(year, month - 1, day).toLocaleDateString('en-GB', DAY_FORMAT)
  }
  const moment = new Date(value)
  if (Number.isNaN(moment.getTime())) return ''
  return moment.toLocaleDateString('en-GB', { ...DAY_FORMAT, timeZone: 'Asia/Karachi' })
}

/** Today's local date as "YYYY-MM-DD", for date inputs. */
export function todayISO() {
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/**
 * A profit or loss in plain words, for showing it with a label and a colour:
 * 250000 -> { label: 'Profit', value: 'Rs 250,000', tone: 'success' }.
 */
export function profitOrLoss(amount, { profit = 'Profit', loss = 'Loss' } = {}) {
  if (amount > 0) return { label: profit, value: formatMoney(amount), tone: 'success', sign: '+' }
  if (amount < 0) return { label: loss, value: formatMoney(-amount), tone: 'danger', sign: '−' }
  return { label: `No ${profit.toLowerCase()} or ${loss.toLowerCase()}`, value: formatMoney(0), tone: 'default', sign: '' }
}

/** Share of a total as a percentage, e.g. 20 or 33.33 */
export function percentOf(part, total) {
  if (!total) return 0
  return Number(((part / total) * 100).toFixed(2))
}

/** Keep digits only and add dashes: "4210112345671" -> "42101-1234567-1" */
export function formatCnic(value) {
  const digits = value.replace(/\D/g, '').slice(0, 13)
  return [digits.slice(0, 5), digits.slice(5, 12), digits.slice(12)].filter(Boolean).join('-')
}

export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}
