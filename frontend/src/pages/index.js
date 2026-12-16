// Each page is its own file that downloads when it is first opened, so the first
// screen loads only what it needs.
import { lazy } from 'react'

const loaders = {
  // The frame around the signed-in pages (header, menus, page animations). The login
  // screen does not need it, so it is a separate file too.
  AppLayout: () => import('../components/AppLayout'),
  Login: () => import('./Login'),
  Dashboard: () => import('./Dashboard'),
  PropertiesPage: () => import('./properties/PropertiesPage'),
  PropertyDetailPage: () => import('./properties/PropertyDetailPage'),
  PropertyFormPage: () => import('./properties/PropertyFormPage'),
  PeoplePage: () => import('./people/PeoplePage'),
  PersonDetailPage: () => import('./people/PersonDetailPage'),
  PersonFormPage: () => import('./people/PersonFormPage'),
  SalesPage: () => import('./sales/SalesPage'),
  SaleDetailPage: () => import('./sales/SaleDetailPage'),
  SaleFormPage: () => import('./sales/SaleFormPage'),
  ReportsPage: () => import('./reports/ReportsPage'),
  AccountPage: () => import('./AccountPage'),
}

export const AppLayout = lazy(loaders.AppLayout)
export const Login = lazy(loaders.Login)
export const Dashboard = lazy(loaders.Dashboard)
export const PropertiesPage = lazy(loaders.PropertiesPage)
export const PropertyDetailPage = lazy(loaders.PropertyDetailPage)
export const PropertyFormPage = lazy(loaders.PropertyFormPage)
export const PeoplePage = lazy(loaders.PeoplePage)
export const PersonDetailPage = lazy(loaders.PersonDetailPage)
export const PersonFormPage = lazy(loaders.PersonFormPage)
export const SalesPage = lazy(loaders.SalesPage)
export const SaleDetailPage = lazy(loaders.SaleDetailPage)
export const SaleFormPage = lazy(loaders.SaleFormPage)
export const ReportsPage = lazy(loaders.ReportsPage)
export const AccountPage = lazy(loaders.AccountPage)

/** Start downloading the frame now, while the app checks a saved login with the server. */
export function preloadLayout() {
  loaders.AppLayout().catch(() => {})
}

/** The frame and the dashboard: what the browser shows right after signing in. */
export function preloadAfterLogin() {
  loaders.AppLayout().catch(() => {})
  loaders.Dashboard().catch(() => {})
}

let preloaded = false

/**
 * Download the other pages in the background once the browser is idle, so opening them is
 * instant. Signed-in pages call this; the login page does not, so it loads only itself.
 */
export function preloadPages() {
  if (preloaded) return
  preloaded = true
  const loadAll = () => Object.values(loaders).forEach((load) => load().catch(() => {}))
  if ('requestIdleCallback' in window) window.requestIdleCallback(loadAll, { timeout: 4000 })
  else setTimeout(loadAll, 2000)
}
