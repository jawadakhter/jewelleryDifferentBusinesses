// Small building blocks shared by all pages.
import { Alert, Avatar, Button, Chip, Spinner, buttonVariants } from '@heroui/react'
import { ArrowLeft, RefreshCw } from 'lucide-react'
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
          <Link
            to={back.to}
            className="mb-2 inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            {back.label}
          </Link>
        )}
        <h1 className="font-serif text-2xl font-semibold text-balance sm:text-3xl">{title}</h1>
        {description && <div className="mt-1 text-sm text-muted">{description}</div>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function PersonAvatar({ person, size = 'md', className }) {
  return (
    <Avatar size={size} color="accent" variant="soft" className={className}>
      {person?.photo_url && <Avatar.Image src={person.photo_url} alt={person.name} />}
      <Avatar.Fallback>{initials(person?.name)}</Avatar.Fallback>
    </Avatar>
  )
}

export function StatusChip({ status, size = 'sm' }) {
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
      <h2 className="font-serif text-lg font-semibold">{title}</h2>
      {description && <p className="mt-1 max-w-sm text-sm text-balance text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function LoadingState({ label = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-sm text-muted" role="status">
      <Spinner />
      {label}
    </div>
  )
}

export function ErrorState({ error, onRetry }) {
  return (
    <Alert status="danger" className="my-6">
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

/** Label + value pair used in summary cards. */
export function Stat({ label, value, hint, tone = 'default', size = 'lg', className = '' }) {
  const tones = {
    default: 'text-foreground',
    success: 'text-success',
    warning: 'text-warning',
    danger: 'text-danger',
    accent: 'text-accent',
  }
  const sizes = { md: 'text-sm sm:text-base', lg: 'text-lg sm:text-xl' }
  return (
    <div className={`min-w-0 ${className}`}>
      <p className="text-xs font-medium tracking-wide text-muted uppercase">{label}</p>
      <p className={`mt-1 truncate font-semibold tabular-nums ${sizes[size]} ${tones[tone]}`}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </div>
  )
}
