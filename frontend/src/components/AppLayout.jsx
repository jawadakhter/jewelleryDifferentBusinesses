import { Avatar, Button, Drawer, Toast } from '@heroui/react'
import { motion } from 'framer-motion'
import { Building2, FileText, HandCoins, LayoutDashboard, LogOut, Menu, UserCog, Users } from 'lucide-react'
import { Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/context'
import { initials } from '../lib/format'
import { preloadPages } from '../pages'
import BrandMark from './BrandMark'
import { LoadingState, PendingButton } from './ui'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/properties', label: 'Properties', icon: Building2 },
  { to: '/people', label: 'People', icon: Users },
  { to: '/sales', label: 'Sales', icon: HandCoins },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/account', label: 'My account', icon: UserCog },
]

// From this width (Tailwind's lg) the sidebar stays on screen. Narrower screens get a
// menu button that slides the same sidebar in.
const SIDEBAR_SCREEN = '(min-width: 64rem)'

export default function AppLayout() {
  const location = useLocation()
  // Animate when moving between sections, not on every small URL change.
  const section = location.pathname.split('/')[1]

  const [menuOpen, setMenuOpen] = useState(false)
  // Going to another page closes the menu, also when that happens with the back button.
  const [menuPath, setMenuPath] = useState(location.pathname)
  if (menuPath !== location.pathname) {
    setMenuPath(location.pathname)
    setMenuOpen(false)
  }

  useEffect(() => {
    preloadPages()
  }, [])

  // Turning a tablet sideways can bring the sidebar out while the menu is still open.
  useEffect(() => {
    const wide = window.matchMedia(SIDEBAR_SCREEN)
    const closeMenu = () => {
      if (wide.matches) setMenuOpen(false)
    }
    wide.addEventListener('change', closeMenu)
    return () => wide.removeEventListener('change', closeMenu)
  }, [])

  return (
    <div className="min-h-dvh lg:pl-64 print:pl-0">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-surface lg:flex print:hidden!">
        <Sidebar pillId="sidebar-pill" />
      </aside>

      {/* Narrower screens: a top bar whose button slides the sidebar in. The button says
          "Menu" in words: a bare three-line icon means nothing to many older users. */}
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-surface/95 px-3 backdrop-blur-md sm:px-4 lg:hidden print:hidden!">
        <Drawer isOpen={menuOpen} onOpenChange={setMenuOpen}>
          <Button variant="outline" aria-label="Open menu" className="shrink-0 px-4">
            <Menu className="size-5" aria-hidden="true" />
            Menu
          </Button>
          <Drawer.Backdrop>
            <Drawer.Content placement="left">
              <Drawer.Dialog aria-label="Menu" className="w-80 p-0">
                <Drawer.CloseTrigger aria-label="Close menu" className="inset-e-3 top-3.5" />
                <Sidebar pillId="menu-pill" onNavigate={() => setMenuOpen(false)} />
              </Drawer.Dialog>
            </Drawer.Content>
          </Drawer.Backdrop>
        </Drawer>
        <BrandLink />
      </header>

      {/* The "page" container: pages lay out by its width with page-sm:, page-md: and page-lg:
          (see index.css). Pages use the full width, so forms and lists do not sit in a narrow
          strip with empty space on both sides. The cap only matters on screens about 2500px
          wide and up. */}
      <main className="@container/page mx-auto max-w-[120rem] px-4 pt-6 pb-16 sm:px-6 md:pt-8 lg:px-8 lg:pt-10 print:max-w-none print:p-0">
        <motion.div
          key={section}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
          {/* Keeps the sidebar on screen while a page's file downloads. */}
          <Suspense fallback={<LoadingState />}>
            <Outlet />
          </Suspense>
        </motion.div>
      </main>

      {/* Messages like "Payment added". Only signed-in pages show them. */}
      <Toast.Provider placement="top" />
    </div>
  )
}

/**
 * Brand, page links and the account menu: the fixed sidebar on wide screens, the slide-in
 * menu on narrower ones. Each copy needs its own pillId (the name of the highlight that
 * slides to the current page), or the highlight would jump between the two copies.
 */
function Sidebar({ pillId, onNavigate }) {
  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div className="flex h-16 shrink-0 items-center px-5">
        <BrandLink onClick={onNavigate} />
      </div>

      <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        <ul className="flex flex-col gap-1.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `relative flex min-h-12 items-center gap-3 rounded-xl px-4 py-3 text-sm outline-none transition-colors focus-visible:status-focused ${
                    isActive ? 'font-semibold text-accent-soft-foreground' : 'font-medium text-foreground hover:bg-default'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId={pillId}
                        className="absolute inset-0 rounded-xl bg-accent-soft"
                        transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                      />
                    )}
                    {/* The darker "soft" accent stays readable on the tinted highlight. */}
                    <Icon className="relative size-5 shrink-0" aria-hidden="true" />
                    <span className="relative">{label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="shrink-0 border-t border-border p-4">
        <Account />
      </div>
    </div>
  )
}

function BrandLink({ onClick }) {
  return (
    <Link
      to="/dashboard"
      onClick={onClick}
      className="flex min-w-0 items-center gap-2.5 rounded-lg text-gold outline-none focus-visible:status-focused"
    >
      <BrandMark size={28} />
      <span className="truncate text-base font-semibold tracking-tight text-foreground sm:text-lg">Business Portal</span>
    </Link>
  )
}

/** Who is signed in, and a plain "Log out" button (not hidden in a menu). */
function Account() {
  const { user, logout } = useAuth()
  const [leaving, setLeaving] = useState(false)

  return (
    <div className="flex flex-col gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar color="accent" variant="soft" aria-hidden="true">
          <Avatar.Fallback>{initials(user.name)}</Avatar.Fallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="truncate text-xs text-muted">{user.email}</p>
        </div>
      </div>
      <PendingButton
        variant="outline"
        fullWidth
        isPending={leaving}
        icon={<LogOut className="size-5" aria-hidden="true" />}
        onPress={() => {
          setLeaving(true)
          logout()
        }}
      >
        Log out
      </PendingButton>
    </div>
  )
}
