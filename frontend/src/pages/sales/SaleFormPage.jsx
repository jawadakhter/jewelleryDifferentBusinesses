import { Button, Card, FieldError, Form, Input, Label, Radio, RadioGroup, SearchField, TextArea, TextField } from '@heroui/react'
import { Building2, Check, CircleCheck, Handshake, Save } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import ChoiceGroup from '../../components/ChoiceGroup'
import MoneyField from '../../components/MoneyField'
import { CardTitle, ErrorState, FormActions, LinkButton, LoadingState, PageHeader, PendingButton, PersonAvatar } from '../../components/ui'
import { api } from '../../lib/api'
import { PROPERTY_TYPES, propertyType } from '../../lib/constants'
import { formatCnic, formatDate, formatMoney, profitOrLoss, todayISO } from '../../lib/format'
import { useApiMutation, useProperties, useSale } from '../../lib/queries'
import { toast } from '../../lib/toast'
import { commissionFrom, percentOfPrice, workOutSale } from './saleMath'
import { WorkingOut } from './saleParts'

export default function SaleFormPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const properties = useProperties()
  const isEdit = Boolean(id)
  const sale = useSale(id, { enabled: isEdit })

  if (properties.isPending || (isEdit && sale.isPending)) return <LoadingState />
  const error = properties.error ?? (isEdit ? sale.error : null)
  if (error) return <ErrorState error={error} onRetry={() => (properties.error ? properties.refetch() : sale.refetch())} />

  return (
    <SaleForm
      sale={isEdit ? sale.data : null}
      properties={properties.data}
      initialPropertyId={Number(searchParams.get('property')) || null}
    />
  )
}

const COMMISSION_CHOICES = [
  { value: 'none', label: 'No commission' },
  { value: 'seller', label: 'From the seller' },
  { value: 'buyer', label: 'From the buyer' },
  { value: 'both', label: 'From both' },
]

function SaleForm({ sale, properties, initialPropertyId }) {
  const navigate = useNavigate()
  const isEdit = Boolean(sale)

  // Properties that can still be sold (and, when editing, the one this sale is for).
  const sellable = properties.filter((p) => !p.sale || p.id === sale?.property.id)

  const [kind, setKind] = useState(sale?.kind ?? 'own')
  const [propertyId, setPropertyId] = useState(
    sale?.property.id ?? (sellable.some((p) => p.id === initialPropertyId) ? initialPropertyId : null),
  )
  const [pickError, setPickError] = useState('')

  const [propertyKind, setPropertyKind] = useState(sale?.kind === 'other' ? sale.property.type : 'plot')
  const [propertyTitle, setPropertyTitle] = useState(sale?.kind === 'other' ? sale.property.title : '')
  const [propertyLocation, setPropertyLocation] = useState(sale?.kind === 'other' ? (sale.property.location ?? '') : '')
  const [propertySize, setPropertySize] = useState(sale?.kind === 'other' ? (sale.property.size ?? '') : '')
  const [ownerName, setOwnerName] = useState(sale?.owner?.name ?? '')
  const [ownerPhone, setOwnerPhone] = useState(sale?.owner?.phone ?? '')
  const [ownerCnic, setOwnerCnic] = useState(sale?.owner?.cnic ?? '')

  const [buyerName, setBuyerName] = useState(sale?.buyer.name ?? '')
  const [buyerPhone, setBuyerPhone] = useState(sale?.buyer.phone ?? '')
  const [buyerCnic, setBuyerCnic] = useState(sale?.buyer.cnic ?? '')

  const [salePrice, setSalePrice] = useState(sale?.sale_price ?? null)
  const [soldOn, setSoldOn] = useState(sale?.sold_on ?? todayISO())
  const [commission, setCommission] = useState(sale ? commissionFrom(sale) : 'none')
  const [sellerCommission, setSellerCommission] = useState(sale?.seller_commission || null)
  const [buyerCommission, setBuyerCommission] = useState(sale?.buyer_commission || null)
  const [costs, setCosts] = useState(sale?.costs || null)
  const [notes, setNotes] = useState(sale?.notes ?? '')

  const own = kind === 'own'
  const property = own ? properties.find((p) => p.id === propertyId) : null
  const takesSeller = commission === 'seller' || commission === 'both'
  const takesBuyer = commission === 'buyer' || commission === 'both'
  const seller = takesSeller ? (sellerCommission ?? 0) : 0
  const buyer = takesBuyer ? (buyerCommission ?? 0) : 0
  const result = workOutSale({ kind, property, salePrice, sellerCommission: seller, buyerCommission: buyer, costs })

  const save = useApiMutation((body) =>
    isEdit ? api(`/sales/${sale.id}`, { method: 'PUT', body }) : api('/sales', { method: 'POST', body }),
  )

  function handleSubmit(event) {
    event.preventDefault()
    if (own && !isEdit && !propertyId) {
      setPickError('Choose the property that was sold.')
      document.getElementById('property-picker')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    const body = {
      sold_on: soldOn,
      sale_price: salePrice,
      buyer_name: buyerName.trim(),
      buyer_phone: buyerPhone.trim() || null,
      buyer_cnic: buyerCnic.trim() || null,
      seller_commission: seller,
      buyer_commission: buyer,
      costs: costs ?? 0,
      notes: notes.trim() || null,
    }
    if (!isEdit) body.kind = kind
    if (own && !isEdit) body.property_id = propertyId
    if (!own) {
      Object.assign(body, {
        property_type: propertyKind,
        property_title: propertyTitle.trim(),
        property_location: propertyLocation.trim() || null,
        property_size: propertySize.trim() || null,
        owner_name: ownerName.trim(),
        owner_phone: ownerPhone.trim() || null,
        owner_cnic: ownerCnic.trim() || null,
      })
    }

    save.mutate(body, {
      onSuccess: ({ data }) => {
        toast.success(isEdit ? 'Sale updated' : 'Sale saved')
        navigate(`/sales/${data.id}`, { replace: true })
      },
      onError: (err) => {
        if (err.errors?.property_id) setPickError(err.errors.property_id[0])
        else if (!Object.keys(err.errors ?? {}).length) toast.danger(err.message)
      },
    })
  }

  const backTo = isEdit ? `/sales/${sale.id}` : '/sales'

  return (
    <>
      <PageHeader
        title={isEdit ? 'Edit sale' : 'Record a sale'}
        description={
          isEdit ? sale.property.title : 'What was sold, to whom, for how much, and the commission. The profit and each partner’s money are worked out for you.'
        }
        back={{ to: backTo, label: isEdit ? 'Back to sale' : 'Sales' }}
      />

      <Form onSubmit={handleSubmit} validationErrors={save.error?.errors} className="flex flex-col gap-4">
        <Step number={1} title="Which property was sold?">
          {isEdit ? (
            own ? (
              <ChosenProperty property={property ?? { ...sale.property, total_price: sale.property.purchase_price, partners: sale.partners }} />
            ) : null
          ) : (
            <KindChoice value={kind} onChange={(value) => { setKind(value); setPickError('') }} />
          )}

          {own && !isEdit && (
            <PropertyPicker
              properties={sellable}
              allSold={properties.length > 0 && sellable.length === 0}
              value={propertyId}
              onChange={(value) => {
                setPropertyId(value)
                setPickError('')
              }}
              error={pickError}
            />
          )}

          {!own && (
            <div className="flex flex-col gap-6">
              <ChoiceGroup
                label="What was sold?"
                name="property_type"
                value={propertyKind}
                onChange={setPropertyKind}
                options={PROPERTY_TYPES.map((t) => ({ value: t.key, label: t.label }))}
              />
              <div className="grid grid-cols-1 gap-6 page-sm:grid-cols-2 page-lg:grid-cols-3">
                <TextField name="property_title" value={propertyTitle} onChange={setPropertyTitle} isRequired>
                  <Label>Property name</Label>
                  <Input placeholder="e.g. House B-112, Block 7" />
                  <FieldError />
                </TextField>
                <TextField name="property_location" value={propertyLocation} onChange={setPropertyLocation}>
                  <Label>Location</Label>
                  <Input placeholder="e.g. North Nazimabad, Karachi" />
                  <FieldError />
                </TextField>
                <TextField name="property_size" value={propertySize} onChange={setPropertySize}>
                  <Label>Size</Label>
                  <Input placeholder="e.g. 240 sq yd" />
                  <FieldError />
                </TextField>
                <TextField name="owner_name" value={ownerName} onChange={setOwnerName} isRequired>
                  <Label>Owner’s name</Label>
                  <Input placeholder="Who the property belonged to" autoComplete="off" />
                  <FieldError />
                </TextField>
                <TextField name="owner_phone" type="tel" value={ownerPhone} onChange={setOwnerPhone}>
                  <Label>Owner’s phone</Label>
                  <Input placeholder="0300-1234567 (optional)" autoComplete="off" />
                  <FieldError />
                </TextField>
                <TextField name="owner_cnic" value={ownerCnic} onChange={(text) => setOwnerCnic(formatCnic(text))}>
                  <Label>Owner’s CNIC</Label>
                  <Input placeholder="42101-1234567-1 (optional)" inputMode="numeric" autoComplete="off" />
                  <FieldError />
                </TextField>
              </div>
            </div>
          )}
        </Step>

        <Step number={2} title="Who bought it?">
          <div className="grid grid-cols-1 gap-6 page-sm:grid-cols-2 page-lg:grid-cols-3">
            <TextField name="buyer_name" value={buyerName} onChange={setBuyerName} isRequired>
              <Label>Buyer’s name</Label>
              <Input placeholder="Full name" autoComplete="off" />
              <FieldError />
            </TextField>
            <TextField name="buyer_phone" type="tel" value={buyerPhone} onChange={setBuyerPhone}>
              <Label>Buyer’s phone</Label>
              <Input placeholder="0300-1234567 (optional)" autoComplete="off" />
              <FieldError />
            </TextField>
            <TextField name="buyer_cnic" value={buyerCnic} onChange={(text) => setBuyerCnic(formatCnic(text))}>
              <Label>Buyer’s CNIC</Label>
              <Input placeholder="42101-1234567-1 (optional)" inputMode="numeric" autoComplete="off" />
              <FieldError />
            </TextField>
          </div>
        </Step>

        <Step number={3} title="Price and commission">
          <div className="grid grid-cols-1 gap-6 page-sm:grid-cols-2 page-lg:grid-cols-3">
            <MoneyField label="Sale price" name="sale_price" value={salePrice} onChange={setSalePrice} isRequired description="What the buyer pays for the property." />
            <TextField name="sold_on" type="date" value={soldOn} onChange={setSoldOn} isRequired>
              <Label>Date of sale</Label>
              <Input />
              <FieldError />
            </TextField>
          </div>

          <ChoiceGroup
            label="Commission you took"
            value={commission}
            onChange={setCommission}
            options={COMMISSION_CHOICES}
            description={
              own
                ? 'Commission from the seller’s side comes out of the owners’ money. The buyer pays their commission on top of the price.'
                : 'The commission is what you earn on this sale.'
            }
          />

          {(takesSeller || takesBuyer) && (
            <div className="grid grid-cols-1 gap-6 page-md:grid-cols-2">
              {takesSeller && (
                <CommissionField
                  label={own ? 'Commission from the seller’s side' : 'Commission from the seller'}
                  name="seller_commission"
                  value={sellerCommission}
                  onChange={setSellerCommission}
                  price={salePrice}
                />
              )}
              {takesBuyer && (
                <CommissionField
                  label="Commission from the buyer"
                  name="buyer_commission"
                  value={buyerCommission}
                  onChange={setBuyerCommission}
                  price={salePrice}
                />
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 page-md:grid-cols-2">
            <MoneyField
              label={own ? 'Other costs paid from the sale money' : 'Your costs on this sale'}
              name="costs"
              value={costs}
              onChange={setCosts}
              description={own ? 'Transfer fee, tax, another dealer’s commission. Leave empty if none.' : 'Leave empty if none.'}
            />
            <TextField name="notes" value={notes} onChange={setNotes}>
              <Label>Notes</Label>
              <TextArea rows={3} placeholder="Anything worth remembering (optional)" />
              <FieldError />
            </TextField>
          </div>
        </Step>

        <Step number={4} title="Check the result" description="Worked out from what you typed above. It changes as you type.">
          {own && !property ? (
            <p className="text-sm text-muted">Choose the property in step 1 to see the profit or loss.</p>
          ) : (
            <>
              <WorkingOut
                kind={kind}
                salePrice={salePrice ?? 0}
                sellerCommission={seller}
                buyerCommission={buyer}
                costs={costs ?? 0}
                ownersMoney={result.ownersMoney}
                purchasePrice={result.purchasePrice}
                profit={result.profit}
                yourEarning={result.yourEarning}
                ownPart={result.ownPart}
                buyerTotal={result.buyerTotal}
              />
              {own && <PartnersPreview result={result} />}
            </>
          )}
        </Step>

        <FormActions divided={false}>
          <PendingButton type="submit" size="lg" isPending={save.isPending} icon={<Save className="size-5" aria-hidden="true" />}>
            {isEdit ? 'Save changes' : 'Save sale'}
          </PendingButton>
          <LinkButton to={backTo} variant="outline" size="lg">
            Cancel
          </LinkButton>
        </FormActions>
      </Form>
    </>
  )
}

/** A numbered part of the form, so it reads as a short list of steps. */
function Step({ number, title, description, children }) {
  return (
    <Card>
      <Card.Header className="flex-row items-start gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-foreground" aria-hidden="true">
          {number}
        </span>
        <div className="min-w-0 pt-0.5">
          <CardTitle className="text-base font-semibold">
            <span className="sr-only">Step {number}: </span>
            {title}
          </CardTitle>
          {description && <Card.Description>{description}</Card.Description>}
        </div>
      </Card.Header>
      <Card.Content className="gap-6">{children}</Card.Content>
    </Card>
  )
}

const KINDS = [
  {
    value: 'own',
    icon: Building2,
    title: 'One of our properties',
    text: 'Bought by you, with or without partners. Each partner’s money is worked out.',
  },
  {
    value: 'other',
    icon: Handshake,
    title: 'Someone else’s property',
    text: 'You only arranged the sale and took commission.',
  },
]

function KindChoice({ value, onChange }) {
  return (
    <RadioGroup name="kind" value={value} onChange={onChange} isRequired>
      <Label>Whose property was it?</Label>
      <div className="mt-1 grid grid-cols-1 gap-3 page-sm:grid-cols-2">
        {KINDS.map(({ value: key, icon: Icon, title, text }) => (
          <Radio key={key} value={key} className="group">
            <Radio.Content className="relative flex h-full w-full items-start gap-3 rounded-2xl border-2 border-field-border bg-surface p-4 pe-10 transition-colors group-data-selected:border-accent group-data-selected:bg-accent-soft group-data-focus-visible:ring-2 group-data-focus-visible:ring-focus group-data-focus-visible:ring-offset-2">
              <Radio.Control className="sr-only">
                <Radio.Indicator />
              </Radio.Control>
              <CircleCheck className="absolute top-3 right-3 size-5 text-accent opacity-0 transition-opacity group-data-selected:opacity-100" aria-hidden="true" />
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-default text-accent group-data-selected:bg-surface">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-foreground">{title}</span>
                <span className="mt-0.5 block text-sm text-muted">{text}</span>
              </span>
            </Radio.Content>
          </Radio>
        ))}
      </div>
      <FieldError />
    </RadioGroup>
  )
}

/** Search and pick one of the properties that are not sold yet. */
function PropertyPicker({ properties, allSold, value, onChange, error }) {
  const [picking, setPicking] = useState(!value)
  const [search, setSearch] = useState('')
  const chosen = properties.find((p) => p.id === value)
  const query = search.trim().toLowerCase()
  const shown = properties.filter(
    (p) => !query || p.title.toLowerCase().includes(query) || (p.location ?? '').toLowerCase().includes(query),
  )

  if (properties.length === 0) {
    return (
      <div id="property-picker" className="rounded-2xl border-2 border-dashed border-border p-5 text-center text-sm text-muted">
        {allSold ? 'All your properties are already sold.' : 'No properties added yet.'} Add the property on the Properties page first,
        or choose “Someone else’s property”.
        {error && <p className="mt-2 text-xs font-medium text-danger">{error}</p>}
      </div>
    )
  }

  if (chosen && !picking) {
    return (
      <div id="property-picker" className="flex flex-col gap-2">
        <p className="text-sm font-medium">Property</p>
        <ChosenProperty property={chosen} action={<Button size="sm" variant="outline" onPress={() => setPicking(true)}>Choose another</Button>} />
      </div>
    )
  }

  return (
    <div id="property-picker" className="flex flex-col gap-3">
      <p id="property-picker-label" className="text-sm font-medium">
        Choose the property <span className="text-danger" aria-hidden="true">*</span>
      </p>
      <SearchField aria-label="Search properties" value={search} onChange={setSearch} className="page-md:max-w-md">
        <SearchField.Group>
          <SearchField.SearchIcon />
          <SearchField.Input placeholder="Name or location" />
          <SearchField.ClearButton />
        </SearchField.Group>
      </SearchField>
      <div className="max-h-80 overflow-y-auto rounded-2xl border-2 border-border" role="listbox" aria-labelledby="property-picker-label">
        {shown.length === 0 ? (
          <p className="p-5 text-center text-sm text-muted">No property found. Try another word.</p>
        ) : (
          shown.map((p) => {
            const type = propertyType(p.type)
            const selected = p.id === value
            return (
              <button
                key={p.id}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(p.id)
                  setPicking(false)
                }}
                className={`flex min-h-16 w-full items-center gap-3 border-b border-separator px-3 py-2.5 text-left last:border-b-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-focus focus-visible:ring-inset ${
                  selected ? 'bg-accent-soft' : 'hover:bg-default/50'
                }`}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                  <type.icon className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{p.title}</span>
                  <span className="block text-xs text-muted">
                    {[p.location, `Bought for ${formatMoney(p.total_price)}`, partnerCount(p.partners.length)].filter(Boolean).join(' · ')}
                  </span>
                </span>
                {selected && <Check className="size-5 shrink-0 text-accent" aria-hidden="true" />}
              </button>
            )
          })
        )}
      </div>
      {error && <p className="text-xs font-medium text-danger">{error}</p>}
    </div>
  )
}

const partnerCount = (count) => (count === 0 ? 'No partners' : `${count} ${count === 1 ? 'partner' : 'partners'}`)

/** The chosen property: what it cost and who owns it. */
function ChosenProperty({ property, action }) {
  const type = propertyType(property.type)
  const partners = property.partners ?? []
  return (
    <div className="flex flex-col gap-3 rounded-2xl border-2 border-accent bg-accent-soft/60 p-4 page-sm:flex-row page-sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface text-accent">
          <type.icon className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-base font-semibold wrap-break-word">{property.title}</p>
          <p className="text-sm text-muted">
            Bought for <strong className="text-foreground">{formatMoney(property.total_price)}</strong>
            {property.purchase_date && ` on ${formatDate(property.purchase_date)}`} · {partnerCount(partners.length)}
          </p>
        </div>
      </div>
      {action}
    </div>
  )
}

/** A commission amount, with buttons that fill in 1% or 2% of the sale price. */
function CommissionField({ label, name, value, onChange, price }) {
  return (
    <div className="flex flex-col gap-2">
      <MoneyField label={label} name={name} value={value} onChange={onChange} />
      {price > 0 && (
        <div className="flex flex-wrap gap-2">
          {[1, 2].map((percent) => {
            const amount = percentOfPrice(price, percent)
            return (
              <Button key={percent} size="sm" variant="outline" onPress={() => onChange(amount)} aria-label={`Use ${percent}% of the sale price, ${formatMoney(amount)}`}>
                {percent}% = {formatMoney(amount)}
              </Button>
            )
          })}
        </div>
      )}
    </div>
  )
}

/** What each partner would get back, shown under the working out. */
function PartnersPreview({ result }) {
  if (result.partners.length === 0) {
    return <p className="text-sm text-muted">This property has no partners, so all of the money is yours.</p>
  }

  return (
    <section>
      <h3 className="mb-2 text-sm font-semibold">What each partner gets back</h3>
      <ul className="divide-y divide-separator rounded-2xl border-2 border-border">
        {result.partners.map(({ partner, profit, getsBack }) => {
          const change = profitOrLoss(profit)
          return (
            <li key={partner.id} className="flex flex-col gap-2 px-3 py-3 page-md:flex-row page-md:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <PersonAvatar person={partner.person} size="sm" />
                <p className="truncate text-sm font-semibold">{partner.person.name}</p>
              </div>
              <p className="text-sm text-muted tabular-nums">
                Paid {formatMoney(partner.paid_amount)} · {change.label}{profit !== 0 && ` ${change.value}`} ·{' '}
                <span className={`font-semibold ${getsBack < 0 ? 'text-danger' : 'text-foreground'}`}>
                  {getsBack < 0 ? `Still owes ${formatMoney(-getsBack)}` : `Gets back ${formatMoney(getsBack)}`}
                </span>
              </p>
            </li>
          )
        })}
        {result.ownPart && (
          <li className="flex flex-col gap-1 px-3 py-3 page-md:flex-row page-md:items-center page-md:justify-between">
            <p className="text-sm font-semibold">Your own part (no partner)</p>
            <p className="text-sm text-muted tabular-nums">
              Cost {formatMoney(result.ownPart.cost)} · <span className="font-semibold text-foreground">Gets {formatMoney(result.ownPart.saleShare)}</span>
            </p>
          </li>
        )}
      </ul>
    </section>
  )
}
