import { House, LandPlot, Store } from 'lucide-react'

export const PROPERTY_TYPES = [
  { key: 'plot', label: 'Plot', plural: 'Plots', icon: LandPlot },
  { key: 'house', label: 'House', plural: 'Houses', icon: House },
  { key: 'shop', label: 'Shop', plural: 'Shops', icon: Store },
]

export function propertyType(key) {
  return PROPERTY_TYPES.find((type) => type.key === key) ?? PROPERTY_TYPES[0]
}

// Payment status of one partner in one property.
export const PAYMENT_STATUS = {
  paid: { label: 'Paid', color: 'success' },
  partial: { label: 'Partly paid', color: 'warning' },
  unpaid: { label: 'Not paid', color: 'danger' },
}
