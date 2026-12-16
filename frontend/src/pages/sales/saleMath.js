// The money of a sale, worked out while the form is filled in. The same rules as the
// server (backend/app/Models/Sale.php), which works out the saved numbers.

/** money × share ÷ base, rounded down, exact for any amount. */
function portion(money, share, base) {
  if (!money || !share) return 0
  return Number((BigInt(money) * BigInt(share)) / BigInt(base))
}

/**
 * @param kind 'own' (one of our properties) or 'other' (someone else's)
 * @param property for 'own': the property, with its partners (share_amount, paid_amount)
 */
export function workOutSale({ kind, property, salePrice, sellerCommission, buyerCommission, costs }) {
  const price = salePrice ?? 0
  const seller = sellerCommission ?? 0
  const buyer = buyerCommission ?? 0
  const otherCosts = costs ?? 0
  const commission = seller + buyer
  const buyerTotal = price + buyer

  if (kind !== 'own' || !property) {
    return {
      buyerTotal,
      commission,
      ownersMoney: Math.max(price - seller, 0),
      purchasePrice: null,
      profit: null,
      yourEarning: commission - otherCosts,
      partners: [],
      ownPart: null,
    }
  }

  const partners = [...(property.partners ?? [])].sort((a, b) => a.id - b.id)
  const purchasePrice = property.total_price
  const sharesTotal = partners.reduce((total, partner) => total + partner.share_amount, 0)
  const money = Math.max(price - seller - otherCosts, 0)
  const base = Math.max(purchasePrice, sharesTotal, 1)

  const parts = partners.map((partner) => portion(money, partner.share_amount, base))
  let ownPart = null

  if (partners.length > 0 && sharesTotal >= purchasePrice) {
    // All of it is the partners': the rupees lost to rounding go one each to the first partners.
    let left = money - parts.reduce((a, b) => a + b, 0)
    const takers = partners.map((partner, index) => (partner.share_amount > 0 ? index : -1)).filter((index) => index >= 0)
    for (let n = 0; left > 0 && takers.length > 0; n++, left--) parts[takers[n % takers.length]]++
  } else {
    const ownMoney = money - parts.reduce((a, b) => a + b, 0)
    const ownCost = purchasePrice - sharesTotal
    ownPart = { cost: ownCost, saleShare: ownMoney, profit: ownMoney - ownCost }
  }

  return {
    buyerTotal,
    commission,
    ownersMoney: money,
    purchasePrice,
    profit: money - purchasePrice,
    yourEarning: commission + (ownPart?.profit ?? 0),
    partners: partners.map((partner, index) => {
      const profit = parts[index] - partner.share_amount
      return { partner, saleShare: parts[index], profit, getsBack: partner.paid_amount + profit }
    }),
    ownPart,
  }
}

/** Which sides commission was taken from, worked out from the saved amounts. */
export function commissionFrom(sale) {
  if (!sale) return 'both'
  const seller = sale.seller_commission > 0
  const buyer = sale.buyer_commission > 0
  if (seller && buyer) return 'both'
  if (seller) return 'seller'
  if (buyer) return 'buyer'
  return 'none'
}

/** "1%" of the sale price, rounded to whole rupees. */
export function percentOfPrice(price, percent) {
  return Math.round(((price ?? 0) * percent) / 100)
}

/** Search a sale by property, place, buyer or owner. `query` is lower case. */
export function saleMatches(sale, query) {
  if (!query) return true
  return [sale.property.title, sale.property.location, sale.buyer.name, sale.buyer.phone, sale.owner?.name]
    .filter(Boolean)
    .some((text) => text.toLowerCase().includes(query))
}
