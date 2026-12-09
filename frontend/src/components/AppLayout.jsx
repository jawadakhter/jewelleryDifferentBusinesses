import { Avatar, Button, Dropdown, Label, Toast } from '@heroui/react'
import { motion } from 'framer-motion'
import { Building2, LayoutDashboard, LogOut, Users } from 'lucide-react'
import { Suspense, useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/context'
import { initials } from '../lib/format'
import { preloadPages } from '../pages'
import BrandMark from './BrandMark'
import { LoadingState } from './ui'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/properties', label: 'Properties', icon: Building2 },
  { to: '/people', label: 'People', icon: Users },
]

export default function AppLayout() {
  const { user, logout } = useAuth()
  const location = useLocation()
  // Animate when moving between sections, not on every small URL change.
  const section = location.pathname.split('/')[1]

  useEffect(() => {
    preloadPages()
  }, [])

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link to="/dashboard" className="flex min-w-0 items-center gap-2.5 text-gold">
            <BrandMark size={28} />
            <span className="truncate text-base font-semibold tracking-tight text-foreground sm:text-lg">
              Business Portal
            </span>
          </Link>

          {/* Desktop navigation */}
          <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Main">
            {NAV_ITEMS.map(({ to, label }) => (
              <NavLink key={to} to={to} className="relative rounded-full px-4 py-2 text-sm font-medium">
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="nav-pill"
                        className="absolute inset-0 rounded-full bg-accent-soft"
                        transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                      />
                    )}
                    {/* The darker "soft" accent stays readable on the tinted pill. */}
                    <span className={`relative ${isActive ? 'text-accent-soft-foreground' : 'text-muted hover:text-foreground'}`}>
                      {label}
                    </span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto shrink-0">
            <Dropdown>
              {/* Screen readers hear "Admin, account menu": the name it shows, so voice control
                  ("click Admin") works too. On phones the name is for screen readers only. */}
              <Button variant="ghost" className="gap-2 px-1.5 sm:px-2">
                <Avatar size="sm" color="accent" variant="soft" aria-hidden="true">
                  <Avatar.Fallback>{initials(user.name)}</Avatar.Fallback>
                </Avatar>
                <span className="max-w-40 truncate text-sm font-medium max-sm:sr-only">{user.name}</span>
                <span className="sr-only">, account menu</span>
              </Button>
              <Dropdown.Popover placement="bottom end">
                <Dropdown.Menu onAction={(key) => key === 'logout' && logout()}>
                  <Dropdown.Item id="logout" textValue="Log out" variant="danger">
                    <LogOut className="size-4" aria-hidden="true" />
                    <Label>Log out</Label>
                  </Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown.Popover>
            </Dropdown>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 pb-28 sm:px-6 md:pt-8 md:pb-16">
        <motion.div
          key={section}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
          {/* Keeps the header and navigation on screen while a page's file downloads. */}
          <Suspense fallback={<LoadingState />}>
            <Outlet />
          </Suspense>
        </motion.div>
      </main>

      {/* Mobile navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
        aria-label="Main"
      >
        <div className="grid grid-cols-3">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 py-2.5 text-xs font-medium transition-colors ${
                  isActive ? 'text-accent' : 'text-muted'
                }`
              }
            >
              <Icon className="size-5" aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Messages like "Payment added". Only signed-in pages show them. */}
      <Toast.Provider placement="top" />
    </div>
  )
}
