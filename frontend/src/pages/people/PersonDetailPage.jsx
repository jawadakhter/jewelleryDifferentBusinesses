import { Button, Card, Modal, ProgressBar } from '@heroui/react'
import { motion } from 'framer-motion'
import { Building2, CalendarDays, ChevronRight, IdCard, ImageOff, Maximize2, Pencil, Phone, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ConfirmDialog from '../../components/ConfirmDialog'
import { CardTitle, EmptyState, ErrorState, LinkButton, LoadingState, PageHeader, PersonAvatar, Stat, StatusChip } from '../../components/ui'
import { api } from '../../lib/api'
import { propertyType } from '../../lib/constants'
import { formatDate, formatMoney, percentOf, profitOrLoss } from '../../lib/format'
import { keys, useApiMutation, usePerson, useSales } from '../../lib/queries'
import { toast } from '../../lib/toast'

export default function PersonDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: person, isPending, error, refetch } = usePerson(id)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [viewing, setViewing] = useState(null) // { url, label } of the photo shown large

  const deletePerson = useApiMutation(() => api(`/people/${id}`, { method: 'DELETE' }), {
    invalidates: [keys.dashboard, keys.peopleList],
    onSuccess: () => {
      toast.success('Person deleted')
      navigate('/people', { replace: true })
    },
  })

  if (isPending) return <LoadingState />
  if (error) return <ErrorState error={error} onRetry={refetch} />

  const { summary } = person
  const isPartner = summary.properties_count > 0
  const cnicPhotos = [
    { label: 'CNIC front', url: person.cnic_front_url },
    { label: 'CNIC back', url: person.cnic_back_url },
  ]

  return (
    <>
      <PageHeader
        back={{ to: '/people', label: 'People' }}
        title={person.name}
        actions={
          <>
            <LinkButton to={`/people/${id}/edit`} variant="secondary">
              <Pencil className="size-4" aria-hidden="true" />
              Edit
            </LinkButton>
            <Button variant="danger-soft" onPress={() => setConfirmDelete(true)}>
              <Trash2 className="size-4" aria-hidden="true" />
              Delete
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 page-lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        {/* Contact details */}
        <Card>
          <Card.Content className="items-center gap-4 text-center sm:flex-row sm:text-left page-lg:flex-col page-lg:text-center">
            {person.photo_url ? (
              <button
                type="button"
                onClick={() => setViewing({ url: person.photo_url, label: `Photo of ${person.name}` })}
                className="shrink-0 rounded-full focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
                aria-label="Show photo larger"
              >
                <PersonAvatar person={person} className="size-24 text-2xl" />
              </button>
            ) : (
              <PersonAvatar person={person} className="size-24 shrink-0 text-2xl" />
            )}
            <dl className="w-full space-y-3 text-sm">
              <div className="flex items-center justify-center gap-2 sm:justify-start page-lg:justify-center">
                <dt className="sr-only">Phone</dt>
                <Phone className="size-5 shrink-0 text-muted" aria-hidden="true" />
                <dd>
                  {person.phone ? (
                    <a href={`tel:${person.phone}`} className="font-medium text-link underline underline-offset-4 hover:text-foreground">
                      {person.phone}
                    </a>
                  ) : (
                    <span className="text-muted">No phone added</span>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-center gap-2 sm:justify-start page-lg:justify-center">
                <dt className="sr-only">CNIC</dt>
                <IdCard className="size-5 shrink-0 text-muted" aria-hidden="true" />
                <dd className={person.cnic ? 'font-medium tabular-nums' : 'text-muted'}>{person.cnic || 'No CNIC added'}</dd>
              </div>
              <div className="flex items-center justify-center gap-2 sm:justify-start page-lg:justify-center">
                <dt className="sr-only">Added on</dt>
                <CalendarDays className="size-5 shrink-0 text-muted" aria-hidden="true" />
                <dd className="text-muted">Added {formatDate(person.created_at)}</dd>
              </div>
            </dl>
          </Card.Content>
        </Card>

        {/* CNIC photos */}
        <Card>
          <Card.Header>
            <CardTitle className="text-base font-semibold">CNIC photos</CardTitle>
          </Card.Header>
          <Card.Content>
            <div className="grid grid-cols-2 gap-3">
              {cnicPhotos.map((photo) =>
                photo.url ? (
                  <button
                    key={photo.label}
                    type="button"
                    onClick={() => setViewing(photo)}
                    className="group relative aspect-[1.586] overflow-hidden rounded-xl border border-border focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
                    aria-label={`Show ${photo.label} larger`}
                  >
                    <img
                      src={photo.url}
                      alt={photo.label}
                      loading="lazy"
                      decoding="async"
                      className="size-full object-cover transition-transform group-hover:scale-105"
                    />
                    <span className="absolute right-2 bottom-2 grid size-9 place-items-center rounded-full bg-black/60 text-white">
                      <Maximize2 className="size-4" aria-hidden="true" />
                    </span>
                  </button>
                ) : (
                  <div
                    key={photo.label}
                    className="flex aspect-[1.586] flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border p-2 text-center text-xs text-muted"
                  >
                    <ImageOff className="size-5" aria-hidden="true" />
                    {photo.label} not added
                  </div>
                ),
              )}
            </div>
            {(!person.cnic_front_url || !person.cnic_back_url) && (
              <Link to={`/people/${id}/edit`} className="mt-3 self-start text-sm font-medium text-link underline underline-offset-4 hover:text-foreground">
                Add CNIC photos
              </Link>
            )}
          </Card.Content>
        </Card>
      </div>

      {/* Money across all properties */}
      <Card className="mt-4">
        <Card.Content className="@container">
          <div className="grid grid-cols-1 gap-3 @xs:grid-cols-2 @xs:gap-4 @3xl:grid-cols-4">
            <Stat label="Properties" value={summary.properties_count} adapt="xs" />
            <Stat label="Total to pay" value={formatMoney(summary.share_total)} adapt="xs" />
            <Stat label="Paid" value={formatMoney(summary.paid_total)} tone="success" adapt="xs" />
            <Stat
              label="Left to pay"
              value={formatMoney(summary.pending_total)}
              tone={summary.pending_total > 0 ? 'warning' : 'success'}
              adapt="xs"
            />
          </div>
        </Card.Content>
      </Card>

      {/* Properties this person is in */}
      <section className="mt-8" aria-labelledby="person-properties">
        <h2 id="person-properties" className="mb-4 text-lg font-semibold">
          Properties
        </h2>
        {!isPartner ? (
          <EmptyState
            icon={Building2}
            title="Not a partner yet"
            description="Open a property and use “Add partner” to add this person to it."
            action={<LinkButton to="/properties" variant="secondary">Go to properties</LinkButton>}
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {person.partnerships.map((partnership, index) => {
              const type = propertyType(partnership.property.type)
              const paid = partnership.share_amount > 0 ? percentOf(partnership.paid_amount, partnership.share_amount) : 0
              return (
                <motion.li key={partnership.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { delay: index * 0.04 } }}>
                  <Link
                    to={`/properties/${partnership.property_id}`}
                    className="group block rounded-3xl focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
                  >
                    <Card className="@container transition-shadow group-hover:shadow-md">
                      <Card.Content className="gap-4 @3xl:flex-row @3xl:items-center">
                        <div className="flex min-w-0 items-center gap-3 @3xl:w-80 @3xl:shrink-0">
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                            <type.icon className="size-5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-base font-semibold">{partnership.property.title}</p>
                            <p className="truncate text-sm text-muted">{partnership.property.location || type.label}</p>
                          </div>
                          <div className="shrink-0">
                            <StatusChip status={partnership.status} />
                          </div>
                        </div>
                        {/* One line per amount on a narrow card, three columns once there is room. */}
                        <div className="@container min-w-0 flex-1">
                          <div className="grid grid-cols-1 gap-2 @sm:grid-cols-3 @sm:gap-3">
                            <Stat label="Total to pay" value={formatMoney(partnership.share_amount)} size="md" adapt="sm" />
                            <Stat label="Paid" value={formatMoney(partnership.paid_amount)} tone="success" size="md" adapt="sm" />
                            <Stat
                              label="Left"
                              value={formatMoney(partnership.remaining_amount)}
                              tone={partnership.remaining_amount > 0 ? 'warning' : 'success'}
                              size="md"
                              adapt="sm"
                            />
                            <ProgressBar
                              aria-label="Paid"
                              value={Math.min(paid, 100)}
                              size="sm"
                              color={partnership.status === 'paid' ? 'success' : 'accent'}
                              className="mt-1 @sm:col-span-3 @sm:mt-0"
                            >
                              <ProgressBar.Track>
                                <ProgressBar.Fill />
                              </ProgressBar.Track>
                            </ProgressBar>
                          </div>
                        </div>
                        <ChevronRight className="hidden size-5 shrink-0 text-muted @3xl:block" aria-hidden="true" />
                      </Card.Content>
                    </Card>
                  </Link>
                </motion.li>
              )
            })}
          </ul>
        )}
      </section>

      <SalesOfPerson personId={person.id} />

      {/* Large photo */}
      <Modal.Backdrop isOpen={Boolean(viewing)} onOpenChange={(isOpen) => !isOpen && setViewing(null)}>
        <Modal.Container size="lg">
          <Modal.Dialog aria-label={viewing?.label ?? 'Photo'}>
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>{viewing?.label}</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              {viewing && (
                <img src={viewing.url} alt={viewing.label} decoding="async" className="max-h-[70vh] w-full rounded-xl object-contain" />
              )}
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      <ConfirmDialog
        isOpen={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={isPartner ? 'This person is still a partner' : `Delete ${person.name}?`}
        confirmLabel="Delete person"
        tone={isPartner ? 'warning' : 'danger'}
        isPending={deletePerson.isPending}
        onConfirm={isPartner ? null : () => deletePerson.mutate(undefined, { onError: (err) => toast.danger(err.message) })}
      >
        {isPartner ? (
          <p>
            {person.name} is a partner in {summary.properties_count}{' '}
            {summary.properties_count === 1 ? 'property' : 'properties'}. Remove them from {summary.properties_count === 1 ? 'it' : 'those'} first, then delete.
          </p>
        ) : (
          <p>Their details and photos will be deleted. This cannot be undone.</p>
        )}
      </ConfirmDialog>
    </>
  )
}

/** Properties of this person that were sold: what they paid, their profit and their money back. */
function SalesOfPerson({ personId }) {
  const { data: sales } = useSales()
  const lines = (sales ?? []).flatMap((sale) =>
    sale.partners.filter((line) => line.person_id === personId).map((line) => ({ sale, line })),
  )
  if (lines.length === 0) return null

  return (
    <section className="mt-8" aria-labelledby="person-sales">
      <h2 id="person-sales" className="text-lg font-semibold">
        Money back from sales
      </h2>
      <p className="mb-4 text-sm text-muted">Properties of this person that were sold, and the money they get back.</p>
      <ul className="flex flex-col gap-3">
        {lines.map(({ sale, line }) => {
          const change = profitOrLoss(line.profit)
          return (
            <li key={sale.id}>
              <Link to={`/sales/${sale.id}`} className="group block rounded-3xl focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none">
                <Card className="@container transition-shadow group-hover:shadow-md">
                  <Card.Content className="gap-4 @3xl:flex-row @3xl:items-center">
                    <div className="min-w-0 @3xl:w-72 @3xl:shrink-0">
                      <p className="truncate text-base font-semibold">{sale.property.title}</p>
                      <p className="text-sm text-muted">
                        Sold {formatDate(sale.sold_on)} for {formatMoney(sale.sale_price)}
                      </p>
                    </div>
                    <div className="@container min-w-0 flex-1">
                      <div className="grid grid-cols-1 gap-2 @sm:grid-cols-2 @2xl:grid-cols-4 @sm:gap-3">
                        <Stat label="Had paid" value={formatMoney(line.paid)} size="md" adapt="sm" />
                        <Stat label={change.label} value={change.value} tone={change.tone} size="md" adapt="sm" />
                        <Stat
                          label={line.gets_back < 0 ? 'Still owes' : 'Gets back'}
                          value={formatMoney(Math.abs(line.gets_back))}
                          tone={line.gets_back < 0 ? 'danger' : 'default'}
                          size="md"
                          adapt="sm"
                        />
                        <Stat
                          label="Still to give"
                          value={formatMoney(line.left_to_give)}
                          hint={`${formatMoney(line.given_back)} given`}
                          tone={line.left_to_give > 0 ? 'warning' : 'success'}
                          size="md"
                          adapt="sm"
                        />
                      </div>
                    </div>
                    <ChevronRight className="hidden size-5 shrink-0 text-muted @3xl:block" aria-hidden="true" />
                  </Card.Content>
                </Card>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
