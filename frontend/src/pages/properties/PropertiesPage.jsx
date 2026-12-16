import { Card, Chip, ProgressBar, SearchField, Tabs } from '@heroui/react'
import { AnimatePresence, motion } from 'framer-motion'
import { Building2, MapPin, Plus, SearchX } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CardTitle, EmptyState, ErrorState, LinkButton, LoadingState, PageHeader, PersonAvatar } from '../../components/ui'
import { PROPERTY_TYPES, propertyType } from '../../lib/constants'
import { formatMoney, percentOf } from '../../lib/format'
import { usePrefetch, useProperties } from '../../lib/queries'

export default function PropertiesPage() {
  const { data: properties, isPending, error, refetch } = useProperties()
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState('')
  // Typing stays smooth: the list catches up a moment later on slow phones.
  const deferredSearch = useDeferredValue(search)

  const typeFilter = PROPERTY_TYPES.some((t) => t.key === searchParams.get('type')) ? searchParams.get('type') : 'all'

  const counts = useMemo(() => {
    const result = { all: properties?.length ?? 0 }
    for (const type of PROPERTY_TYPES) {
      result[type.key] = properties?.filter((p) => p.type === type.key).length ?? 0
    }
    return result
  }, [properties])

  const shown = useMemo(() => {
    const query = deferredSearch.trim().toLowerCase()
    return (properties ?? []).filter(
      (p) =>
        (typeFilter === 'all' || p.type === typeFilter) &&
        (!query || p.title.toLowerCase().includes(query) || p.location?.toLowerCase().includes(query)),
    )
  }, [properties, typeFilter, deferredSearch])

  const header = (
    <PageHeader
      title="Properties"
      description="Plots, houses and shops bought together with partners."
      actions={
        <LinkButton to="/properties/new">
          <Plus className="size-4" aria-hidden="true" />
          Add property
        </LinkButton>
      }
    />
  )

  if (isPending) return (<>{header}<LoadingState /></>)
  if (error) return (<>{header}<ErrorState error={error} onRetry={refetch} /></>)

  if (properties.length === 0) {
    return (
      <>
        {header}
        <EmptyState
          icon={Building2}
          title="No properties yet"
          description="Add the first plot, house or shop that was bought together."
          action={
            <LinkButton to="/properties/new">
              <Plus className="size-4" aria-hidden="true" />
              Add property
            </LinkButton>
          }
        />
      </>
    )
  }

  return (
    <>
      {header}

      <Tabs
        selectedKey={typeFilter}
        onSelectionChange={(key) => setSearchParams(key === 'all' ? {} : { type: key }, { replace: true })}
        className="gap-0"
      >
        <div className="mb-5 flex flex-col gap-3 page-md:flex-row page-md:items-center page-md:justify-between">
          {/* Two by two on a phone, so no choice is hidden off the side; one row from a tablet on. */}
          <Tabs.ListContainer>
            <Tabs.List aria-label="Property type" className="grid w-full grid-cols-2 page-sm:flex page-sm:w-max">
              {[{ key: 'all', plural: 'All' }, ...PROPERTY_TYPES].map(({ key, plural }) => (
                <Tabs.Tab key={key} id={key} className="whitespace-nowrap">
                  {plural}
                  <span className="ms-1.5 text-xs text-muted tabular-nums">{counts[key]}</span>
                  <Tabs.Indicator />
                </Tabs.Tab>
              ))}
            </Tabs.List>
          </Tabs.ListContainer>

          <SearchField aria-label="Search properties" value={search} onChange={setSearch} className="page-md:w-96">
            <SearchField.Group>
              <SearchField.SearchIcon />
              <SearchField.Input placeholder="Name or location" />
              <SearchField.ClearButton />
            </SearchField.Group>
          </SearchField>
        </div>

        {/* One panel that follows the selected tab, so the tab points at the list it
            controls (screen readers announce it) and the cards keep their animations. */}
        <Tabs.Panel id={typeFilter} className="mt-0 p-0">
          {shown.length === 0 ? (
            <EmptyState icon={SearchX} title="Nothing found" description="Try another type or search word." />
          ) : (
            <motion.div layout className="grid grid-cols-1 gap-4 page-sm:grid-cols-2 page-lg:grid-cols-3">
              <AnimatePresence initial={false}>
                {shown.map((property, index) => (
                  <motion.div
                    key={property.id}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0, transition: { delay: Math.min(index, 8) * 0.03 } }}
                    exit={{ opacity: 0, scale: 0.97 }}
                  >
                    <PropertyCard property={property} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </Tabs.Panel>
      </Tabs>
    </>
  )
}

function PropertyCard({ property }) {
  const type = propertyType(property.type)
  const { totals } = property
  const collected = percentOf(totals.paid_total, property.total_price)
  const partners = property.partners ?? []
  const extraPartners = partners.length - 5
  const prefetch = usePrefetch()

  return (
    <Link
      to={`/properties/${property.id}`}
      onPointerEnter={() => prefetch.property(property.id)}
      onFocus={() => prefetch.property(property.id)}
      className="group block h-full rounded-3xl focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
    >
      <Card className="h-full transition-shadow group-hover:shadow-md">
        <Card.Header className="flex-row items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
            <type.icon className="size-5" aria-hidden="true" />
          </span>
          {/* The name gets the whole width, on two lines if it needs them. The type is
              written under it, next to the place. */}
          <div className="min-w-0 flex-1">
            <CardTitle className="line-clamp-2 text-base font-semibold wrap-break-word">
              {property.title}
              {property.sale && (
                <Chip size="sm" variant="soft" color="success" className="ms-2 align-middle">
                  Sold
                </Chip>
              )}
            </CardTitle>
            <Card.Description className="flex min-w-0 items-center gap-1 text-sm">
              <span className="shrink-0 font-medium text-foreground">{type.label}</span>
              {property.location && (
                <>
                  <span aria-hidden="true">·</span>
                  <MapPin className="size-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{property.location}</span>
                </>
              )}
            </Card.Description>
          </div>
        </Card.Header>

        <Card.Content className="gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xl font-semibold tabular-nums">{formatMoney(property.total_price)}</span>
            {property.size && <span className="truncate text-xs text-muted">{property.size}</span>}
          </div>

          <ProgressBar aria-label="Money collected" value={collected} size="sm" color={collected >= 100 ? 'success' : 'accent'}>
            <ProgressBar.Track>
              <ProgressBar.Fill />
            </ProgressBar.Track>
          </ProgressBar>

          <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs font-medium">
            <span className="text-success">{formatMoney(totals.paid_total)} paid</span>
            <span className={totals.pending_total > 0 ? 'text-warning' : 'text-muted'}>
              {totals.pending_total > 0 ? `${formatMoney(totals.pending_total)} due` : 'Nothing due'}
            </span>
          </div>
        </Card.Content>

        <Card.Footer className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          {partners.length === 0 ? (
            <span className="text-xs text-muted">No partners added</span>
          ) : (
            <div className="flex items-center">
              <div className="flex -space-x-2">
                {partners.slice(0, 5).map((partner) => (
                  <PersonAvatar key={partner.id} person={partner.person} size="sm" className="ring-2 ring-surface" />
                ))}
              </div>
              {extraPartners > 0 && <span className="ms-2 text-xs text-muted">+{extraPartners}</span>}
            </div>
          )}
          <span className="text-xs whitespace-nowrap text-muted">
            {totals.partners_count} {totals.partners_count === 1 ? 'partner' : 'partners'}
          </span>
        </Card.Footer>
      </Card>
    </Link>
  )
}
