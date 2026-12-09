import { Avatar, Button, Drawer, Dropdown, Label, Toast } from '@heroui/react'
import { motion } from 'framer-motion'
import { Building2, ChevronsUpDown, LayoutDashboard, LogOut, Menu, Users } from 'lucide-react'
import { Suspense, useEffect, useState } from 'react'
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
    <div className="min-h-dvh lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-surface lg:flex">
        <Sidebar pillId="sidebar-pill" />
      </aside>

      {/* Narrower screens: a top bar whose button slides the sidebar in. */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-surface/90 px-2 backdrop-blur-md sm:px-4 lg:hidden">
        <Drawer isOpen={menuOpen} onOpenChange={setMenuOpen}>
          <Button isIconOnly variant="ghost" aria-label="Open menu">
            <Menu className="size-5" aria-hidden="true" />
          </Button>
          <Drawer.Backdrop>
            <Drawer.Content placement="left">
              <Drawer.Dialog aria-label="Menu" className="w-72 p-0">
                <Drawer.CloseTrigger aria-label="Close menu" className="top-5" />
                <Sidebar pillId="menu-pill" onNavigate={() => setMenuOpen(false)} />
              </Drawer.Dialog>
            </Drawer.Content>
          </Drawer.Backdrop>
        </Drawer>
        <BrandLink />
      </header>

      {/* The "page" container: pages lay out by its width with page-md: and page-lg: (see index.css). */}
      <main className="@container/page mx-auto max-w-6xl px-4 pt-6 pb-16 sm:px-6 md:pt-8 lg:pt-10">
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

      <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
        <ul className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium outline-none transition-colors focus-visible:status-focused ${
                    isActive ? 'text-accent-soft-foreground' : 'text-muted hover:bg-default hover:text-foreground'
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

      <div className="shrink-0 border-t border-border p-3">
        <AccountMenu />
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

function AccountMenu() {
  const { user, logout } = useAuth()

  return (
    <Dropdown>
      {/* Screen readers hear "Admin, account menu": the name it shows, so voice control
          ("click Admin") works too. The email is for the eyes only, to keep that short. */}
      <Button variant="ghost" className="h-auto w-full justify-start gap-3 rounded-xl px-2 py-2 text-left">
        <Avatar size="sm" color="accent" variant="soft" aria-hidden="true">
          <Avatar.Fallback>{initials(user.name)}</Avatar.Fallback>
        </Avatar>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-foreground">{user.name}</span>
          <span className="block truncate text-xs font-normal text-muted" aria-hidden="true">
            {user.email}
          </span>
        </span>
        <span className="sr-only">, account menu</span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted" aria-hidden="true" />
      </Button>
      <Dropdown.Popover placement="top start">
        <Dropdown.Menu onAction={(key) => key === 'logout' && logout()}>
          <Dropdown.Item id="logout" textValue="Log out" variant="danger">
            <LogOut className="size-4" aria-hidden="true" />
            <Label>Log out</Label>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  )
}
