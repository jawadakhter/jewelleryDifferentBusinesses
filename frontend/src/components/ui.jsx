// Small building blocks shared by all pages.
import { Alert, Avatar, Button, Card, Chip, Spinner, buttonVariants } from '@heroui/react'
import { ArrowLeft, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PAYMENT_STATUS } from '../lib/constants'
import { initials } from '../lib/format'

/** A React Router link that looks like a HeroUI button. */
export function LinkButton({ to, variant = 'primary', size = 'md', className, children, ...props }) {
  return (
    <Link to={to} className={buttonVariants({ variant, size, className })} {...props}>
      {children}
    </Link>
  )
}

/** Button that shows a spinner instead of its icon while saving. */
export function PendingButton({ isPending, icon, children, ...props }) {
  return (
    <Button isPending={isPending} {...props}>
      {isPending ? <Spinner color="current" size="sm" /> : icon}
      {children}
    </Button>
  )
}

export function PageHeader({ title, description, back, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back && (
          // Underlined and in the link colour, so it is plainly a way back.
          <Link
            to={back.to}
            className="mb-3 inline-flex min-h-10 items-center gap-2 rounded-lg text-base font-medium text-link underline underline-offset-4 outline-none hover:text-foreground focus-visible:status-focused"
          >
            <ArrowLeft className="size-5" aria-hidden="true" />
            {back.label}
          </Link>
        )}
        <h1 className="text-2xl font-semibold tracking-tight text-balance wrap-break-word sm:text-3xl">{title}</h1>
        {description && <div className="mt-1 text-base text-muted">{description}</div>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-3">{actions}</div>}
    </div>
  )
}

/**
 * The Save and Cancel buttons under a form. On a phone they are full width, one above the
 * other, Save first. From a tablet on they sit side by side at the left, under the fields,
 * where the eye ends up after the last field.
 */
export function FormActions({ children, divided = true }) {
  return (
    <div
      className={`flex flex-col gap-3 *:w-full page-sm:flex-row page-sm:*:w-auto page-sm:*:min-w-44 ${
        divided ? 'border-t border-separator pt-6' : ''
      }`}
    >
      {children}
    </div>
  )
}

const renderH2 = (props) => <h2 {...props} />

/**
 * Card.Title as an <h2>. HeroUI makes it an <h3>, but in this app a card title sits
 * right under the page's <h1>; screen reader users move through a page by heading
 * level, and a skipped level looks like a missing section.
 */
export function CardTitle(props) {
  return <Card.Title render={renderH2} {...props} />
}

export function PersonAvatar({ person, size = 'md', className }) {
  const [failedSrc, setFailedSrc] = useState(null)
  const src = person?.photo_url

  return (
    <Avatar size={size} color="accent" variant="soft" className={className}>
      <Avatar.Fallback>{initials(person?.name)}</Avatar.Fallback>
      {/* A plain lazy <img> (Avatar.Image always downloads at once), so in a long list
          only the photos on screen are downloaded. It fades in over the initials. */}
      {src && failedSrc !== src && (
        <img
          src={src}
          alt={person.name}
          loading="lazy"
          decoding="async"
          onLoad={(event) => (event.currentTarget.dataset.loaded = 'true')}
          onError={() => setFailedSrc(src)}
          className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-200 data-loaded:opacity-100 motion-reduce:transition-none"
        />
      )}
    </Avatar>
  )
}

export function StatusChip({ status, size = 'lg' }) {
  const meta = PAYMENT_STATUS[status] ?? PAYMENT_STATUS.unpaid
  return (
    <Chip size={size} color={meta.color} variant="soft">
      {meta.label}
    </Chip>
  )
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface/70 px-6 py-12 text-center">
      <span className="mb-4 grid size-12 place-items-center rounded-full bg-accent-soft text-accent">
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <h2 className="text-lg font-semibold">{title}</h2>
      {description && <p className="mt-1 max-w-md text-base text-balance text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function LoadingState({ label = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-base text-muted appear-late" role="status">
      <Spinner />
      {label}
    </div>
  )
}

export function ErrorState({ error, onRetry }) {
  return (
    <Alert status="danger" role="alert" className="my-6">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{error?.status === 404 ? 'Not found' : 'Could not load this page'}</Alert.Title>
        <Alert.Description>
          {error?.status === 404 ? 'It may have been deleted.' : error?.message}
        </Alert.Description>
      </Alert.Content>
      {onRetry && error?.status !== 404 && (
        <Button size="sm" variant="secondary" onPress={onRetry}>
          <RefreshCw className="size-4" aria-hidden="true" />
          Retry
        </Button>
      )}
    </Alert>
  )
}

const STAT_TONES = {
  default: 'text-foreground',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
  accent: 'text-accent',
}
const STAT_SIZES = { md: 'text-base sm:text-lg', lg: 'text-lg sm:text-xl', xl: 'text-xl sm:text-2xl' }

// For `adapt`: label and value side by side while the nearest @container is narrower
// than the given size, stacked from that size on. Written out in full for Tailwind.
const STAT_ADAPT = {
  xs: { root: 'flex items-baseline justify-between gap-x-4 @xs:block', value: 'text-right @xs:mt-1 @xs:text-left' },
  sm: { root: 'flex items-baseline justify-between gap-x-4 @sm:block', value: 'text-right @sm:mt-1 @sm:text-left' },
}

/**
 * Label + value pair used in summary cards. Amounts are never cut off with "…": a
 * value that does not fit wraps. Pass `adapt` (with an `@container` around the grid)
 * to put label and value on one line when the card is narrow.
 */
export function Stat({ label, value, hint, tone = 'default', size = 'lg', adapt, className = '' }) {
  const layout = STAT_ADAPT[adapt]
  return (
    <div className={`min-w-0 ${layout?.root ?? ''} ${className}`}>
      {/* Normal case: small capitals are harder to read than ordinary words. */}
      <p className="shrink-0 text-sm font-medium text-muted">{label}</p>
      <div className={`min-w-0 ${layout?.value ?? 'mt-1'}`}>
        <p className={`font-semibold tabular-nums wrap-anywhere ${STAT_SIZES[size]} ${STAT_TONES[tone]}`}>{value}</p>
        {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
      </div>
    </div>
  )
}
