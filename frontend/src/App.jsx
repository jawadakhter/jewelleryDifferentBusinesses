import { QueryClientProvider } from '@tanstack/react-query'
import { Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider'
import { FullPageLoader, GuestOnly, RequireAuth } from './components/RouteGuards'
import { tokenStore } from './lib/api'
import { queryClient } from './lib/queries'
import {
  AppLayout,
  Dashboard,
  Login,
  PeoplePage,
  PersonDetailPage,
  PersonFormPage,
  PropertiesPage,
  PropertyDetailPage,
  PropertyFormPage,
  ReportsPage,
  preloadLayout,
} from './pages'

// Signed in on this device: the frame will be needed, so fetch it alongside the login check.
if (tokenStore.get()) preloadLayout()

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <Suspense fallback={<FullPageLoader />}>
            <Routes>
              <Route element={<GuestOnly />}>
                <Route path="/login" element={<Login />} />
              </Route>

              <Route element={<RequireAuth />}>
                <Route element={<AppLayout />}>
                  <Route path="/dashboard" element={<Dashboard />} />

                  <Route path="/properties" element={<PropertiesPage />} />
                  <Route path="/properties/new" element={<PropertyFormPage />} />
                  <Route path="/properties/:id" element={<PropertyDetailPage />} />
                  <Route path="/properties/:id/edit" element={<PropertyFormPage />} />

                  <Route path="/people" element={<PeoplePage />} />
                  <Route path="/people/new" element={<PersonFormPage />} />
                  <Route path="/people/:id" element={<PersonDetailPage />} />
                  <Route path="/people/:id/edit" element={<PersonFormPage />} />

                  <Route path="/reports" element={<ReportsPage />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </Suspense>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
