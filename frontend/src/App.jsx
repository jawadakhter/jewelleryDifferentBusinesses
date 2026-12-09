import { Toast } from '@heroui/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider'
import AppLayout from './components/AppLayout'
import { GuestOnly, RequireAuth } from './components/RouteGuards'
import { queryClient } from './lib/queries'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import PeoplePage from './pages/people/PeoplePage'
import PersonDetailPage from './pages/people/PersonDetailPage'
import PersonFormPage from './pages/people/PersonFormPage'
import PropertiesPage from './pages/properties/PropertiesPage'
import PropertyDetailPage from './pages/properties/PropertyDetailPage'
import PropertyFormPage from './pages/properties/PropertyFormPage'

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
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
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
      <Toast.Provider placement="top" />
    </QueryClientProvider>
  )
}
