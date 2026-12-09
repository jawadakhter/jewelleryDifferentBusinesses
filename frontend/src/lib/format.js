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

/** "2026-03-15" -> "15 Mar 2026" (read as a local date, not UTC) */
export function formatDate(isoDate) {
  if (!isoDate) return ''
  const [year, month, day] = isoDate.slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

/** Today's local date as "YYYY-MM-DD", for date inputs. */
export function todayISO() {
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** Share of a total as a percentage, e.g. 20 or 33.33 */
export function percentOf(part, total) {
  if (!total) return 0
  return Number(((part / total) * 100).toFixed(2))
}

/** Keep digits only and add dashes: "3520212345671" -> "35202-1234567-1" */
export function formatCnic(value) {
  const digits = value.replace(/\D/g, '').slice(0, 13)
  return [digits.slice(0, 5), digits.slice(5, 12), digits.slice(12)].filter(Boolean).join('-')
}

export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}
