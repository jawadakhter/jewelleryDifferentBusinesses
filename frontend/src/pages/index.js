// Each page is its own file that downloads when it is first opened, so the first
// screen loads only what it needs.
import { lazy } from 'react'

const loaders = {
  Login: () => import('./Login'),
  Dashboard: () => import('./Dashboard'),
  PropertiesPage: () => import('./properties/PropertiesPage'),
  PropertyDetailPage: () => import('./properties/PropertyDetailPage'),
  PropertyFormPage: () => import('./properties/PropertyFormPage'),
  PeoplePage: () => import('./people/PeoplePage'),
  PersonDetailPage: () => import('./people/PersonDetailPage'),
  PersonFormPage: () => import('./people/PersonFormPage'),
}

export const Login = lazy(loaders.Login)
export const Dashboard = lazy(loaders.Dashboard)
export const PropertiesPage = lazy(loaders.PropertiesPage)
export const PropertyDetailPage = lazy(loaders.PropertyDetailPage)
export const PropertyFormPage = lazy(loaders.PropertyFormPage)
export const PeoplePage = lazy(loaders.PeoplePage)
export const PersonDetailPage = lazy(loaders.PersonDetailPage)
export const PersonFormPage = lazy(loaders.PersonFormPage)

let preloaded = false

/** Download the other pages in the background once the browser is idle, so opening them is instant. */
export function preloadPages() {
  if (preloaded) return
  preloaded = true
  const loadAll = () => Object.values(loaders).forEach((load) => load().catch(() => {}))
  if ('requestIdleCallback' in window) window.requestIdleCallback(loadAll, { timeout: 4000 })
  else setTimeout(loadAll, 2000)
}
