import { QueryClient, queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './api'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Do not retry "not found" or "not allowed" answers.
      retry: (failureCount, error) => failureCount < 2 && !(error?.status >= 400 && error?.status < 500),
    },
  },
})

// List and detail keys are kept apart, so a list can be refreshed without
// refetching the page of something that was just deleted.
export const keys = {
  dashboard: ['dashboard'],
  propertyList: ['properties', 'list'],
  property: (id) => ['properties', 'detail', String(id)],
  peopleList: ['people', 'list'],
  person: (id) => ['people', 'detail', String(id)],
  saleList: ['sales', 'list'],
  sale: (id) => ['sales', 'detail', String(id)],
  cashbook: ['cashbook'],
}

const unwrap = (response) => response.data

export function useDashboard() {
  return useQuery({ queryKey: keys.dashboard, queryFn: () => api('/dashboard') })
}

export function useProperties() {
  return useQuery({ queryKey: keys.propertyList, queryFn: () => api('/properties').then(unwrap) })
}

const propertyQuery = (id) => queryOptions({ queryKey: keys.property(id), queryFn: () => api(`/properties/${id}`).then(unwrap) })
const personQuery = (id) => queryOptions({ queryKey: keys.person(id), queryFn: () => api(`/people/${id}`).then(unwrap) })
const saleQuery = (id) => queryOptions({ queryKey: keys.sale(id), queryFn: () => api(`/sales/${id}`).then(unwrap) })

export function useProperty(id) {
  return useQuery(propertyQuery(id))
}

export function usePeople() {
  return useQuery({ queryKey: keys.peopleList, queryFn: () => api('/people').then(unwrap) })
}

export function usePerson(id) {
  return useQuery(personQuery(id))
}

export function useSales() {
  return useQuery({ queryKey: keys.saleList, queryFn: () => api('/sales').then(unwrap) })
}

/** Pass { enabled: false } to skip loading (the sale form uses this for a new sale). */
export function useSale(id, options) {
  return useQuery({ ...saleQuery(id), ...options })
}

/** Every rupee in and out, for the Money report. */
export function useCashbook() {
  return useQuery({ queryKey: keys.cashbook, queryFn: () => api('/cashbook').then(unwrap) })
}

/**
 * Start loading a property, person or sale page when the pointer reaches its link (or it gets
 * keyboard focus), so the page is usually ready by the time it opens. Nothing is
 * fetched again while the data is still fresh.
 */
export function usePrefetch() {
  const client = useQueryClient()
  return {
    property: (id) => client.prefetchQuery(propertyQuery(id)),
    person: (id) => client.prefetchQuery(personQuery(id)),
    sale: (id) => client.prefetchQuery(saleQuery(id)),
  }
}

/**
 * useMutation that refreshes data after a change. By default everything is
 * refreshed; pass `invalidates` (a list of query keys) to refresh only those.
 */
export function useApiMutation(mutationFn, { invalidates, onSuccess, ...options } = {}) {
  const client = useQueryClient()

  return useMutation({
    mutationFn,
    ...options,
    onSuccess: async (...args) => {
      await onSuccess?.(...args)
      if (invalidates) {
        await Promise.all(invalidates.map((queryKey) => client.invalidateQueries({ queryKey })))
      } else {
        await client.invalidateQueries()
      }
    },
  })
}
