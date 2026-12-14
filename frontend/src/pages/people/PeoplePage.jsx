import { Card, SearchField } from '@heroui/react'
import { AnimatePresence, motion } from 'framer-motion'
import { IdCard, Phone, Plus, SearchX, Users } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState, ErrorState, LinkButton, LoadingState, PageHeader, PersonAvatar } from '../../components/ui'
import { formatMoney } from '../../lib/format'
import { usePeople, usePrefetch } from '../../lib/queries'

export default function PeoplePage() {
  const { data: people, isPending, error, refetch } = usePeople()
  const [search, setSearch] = useState('')
  // Typing stays smooth: the list catches up a moment later on slow phones.
  const deferredSearch = useDeferredValue(search)
  const prefetch = usePrefetch()

  const shown = useMemo(() => {
    const query = deferredSearch.trim().toLowerCase()
    const digits = query.replace(/\D/g, '')
    if (!query) return people ?? []
    return (people ?? []).filter(
      (person) =>
        person.name.toLowerCase().includes(query) ||
        (digits && person.phone?.replace(/\D/g, '').includes(digits)) ||
        (digits && person.cnic?.replace(/\D/g, '').includes(digits)),
    )
  }, [people, deferredSearch])

  const header = (
    <PageHeader
      title="People"
      description="Everyone who has put money into a property."
      actions={
        <LinkButton to="/people/new">
          <Plus className="size-4" aria-hidden="true" />
          Add person
        </LinkButton>
      }
    />
  )

  if (isPending) return (<>{header}<LoadingState /></>)
  if (error) return (<>{header}<ErrorState error={error} onRetry={refetch} /></>)

  if (people.length === 0) {
    return (
      <>
        {header}
        <EmptyState
          icon={Users}
          title="No people yet"
          description="Add the people who buy properties with you. Only the name is needed; phone, photo and CNIC can be added any time."
          action={
            <LinkButton to="/people/new">
              <Plus className="size-4" aria-hidden="true" />
              Add person
            </LinkButton>
          }
        />
      </>
    )
  }

  return (
    <>
      {header}

      <SearchField aria-label="Search people" value={search} onChange={setSearch} className="mb-5 sm:max-w-md">
        <SearchField.Group>
          <SearchField.SearchIcon />
          <SearchField.Input placeholder="Name, phone or CNIC" />
          <SearchField.ClearButton />
        </SearchField.Group>
      </SearchField>

      {shown.length === 0 ? (
        <EmptyState icon={SearchX} title="No one found" description="Try another name, phone number or CNIC." />
      ) : (
        <div className="grid grid-cols-1 gap-4 page-sm:grid-cols-2 page-lg:grid-cols-3">
          <AnimatePresence initial={false}>
            {shown.map((person, index) => (
              <motion.div
                key={person.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0, transition: { delay: Math.min(index, 10) * 0.025 } }}
                exit={{ opacity: 0 }}
              >
                <Link
                  to={`/people/${person.id}`}
                  onPointerEnter={() => prefetch.person(person.id)}
                  onFocus={() => prefetch.person(person.id)}
                  className="group block h-full rounded-3xl focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
                >
                  <Card className="h-full transition-shadow group-hover:shadow-md">
                    <Card.Content className="flex-row items-center gap-3">
                      <PersonAvatar person={person} size="lg" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-lg font-semibold">{person.name}</p>
                        <p className="flex items-center gap-1.5 truncate text-base text-muted">
                          <Phone className="size-4 shrink-0" aria-hidden="true" />
                          {person.phone || 'No phone'}
                        </p>
                        <p className="flex items-center gap-1.5 truncate text-base text-muted">
                          <IdCard className="size-4 shrink-0" aria-hidden="true" />
                          {person.cnic || 'No CNIC'}
                        </p>
                      </div>
                    </Card.Content>
                    <Card.Footer className="justify-between gap-3 border-t border-separator pt-3 text-sm">
                      <span className="text-muted">
                        {person.properties_count} {person.properties_count === 1 ? 'property' : 'properties'}
                      </span>
                      <span className="font-medium text-success">{formatMoney(person.paid_total)} paid</span>
                    </Card.Footer>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </>
  )
}
