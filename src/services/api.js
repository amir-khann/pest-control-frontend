const rawApiBaseUrl = import.meta.env.VITE_API_URL?.trim()
const API_BASE_URL = rawApiBaseUrl
  ? `${rawApiBaseUrl.replace(/\/+$/, '').replace(/\/api$/, '')}/api`
  : '/api'

let activeApiRequests = 0
const apiLoadingListeners = new Set()

const notifyApiLoading = () => {
  const isLoading = activeApiRequests > 0
  for (const listener of apiLoadingListeners) {
    listener(isLoading)
  }
}

const beginApiRequest = () => {
  activeApiRequests += 1
  notifyApiLoading()
}

const endApiRequest = () => {
  activeApiRequests = Math.max(0, activeApiRequests - 1)
  notifyApiLoading()
}

export const subscribeApiLoading = (listener) => {
  apiLoadingListeners.add(listener)
  listener(activeApiRequests > 0)
  return () => apiLoadingListeners.delete(listener)
}

const getToken = () => localStorage.getItem('rbs-pest-control-token')

export const apiRequest = async (path, options = {}) => {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  beginApiRequest()
  try {
    const response = await fetch(`${API_BASE_URL}${normalizedPath}`, { ...options, headers })
    const text = await response.text()
    let payload = null
    try {
      payload = text ? JSON.parse(text) : null
    } catch {
      payload = null
    }

    if (!response.ok) {
      throw new Error(payload?.message || 'The server request failed.')
    }

    return payload
  } finally {
    endApiRequest()
  }
}

export const loginApi = (email, password) => apiRequest('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ email, password }),
})

export const getDashboardApi = () => apiRequest('/dashboard')
export const getClientsApi = () => apiRequest('/clients')
export const createClientApi = (payload) => apiRequest('/clients', { method: 'POST', body: JSON.stringify(payload) })
export const updateClientApi = (clientId, payload) => apiRequest(`/clients/${clientId}`, { method: 'PATCH', body: JSON.stringify(payload) })
export const deleteClientApi = (clientId) => apiRequest(`/clients/${clientId}`, { method: 'DELETE' })
export const getSitesApi = () => apiRequest('/sites')
export const getBuildingsApi = () => apiRequest('/buildings')
export const getFloorsApi = () => apiRequest('/floors')
export const getTrapsApi = () => apiRequest('/traps')
export const getInspectionsApi = () => apiRequest('/inspections')
export const createInspectionApi = (payload) => apiRequest('/inspections', {
  method: 'POST',
  body: JSON.stringify(payload),
})
export const createFloorInspectionsApi = (payload) => apiRequest('/inspections/floor', {
  method: 'POST',
  body: JSON.stringify(payload),
})
export const getTasksApi = () => apiRequest('/tasks')
export const getFloorPlansApi = () => apiRequest('/floor-plans')
export const getUsersApi = () => apiRequest('/users')
export const createUserApi = (payload) => apiRequest('/users', { method: 'POST', body: JSON.stringify(payload) })
export const updateUserApi = (userId, payload) => apiRequest(`/users/${userId}`, { method: 'PATCH', body: JSON.stringify(payload) })
export const deleteUserApi = (userId) => apiRequest(`/users/${userId}`, { method: 'DELETE' })

export const createTrapApi = (payload) => apiRequest('/traps', {
  method: 'POST',
  body: JSON.stringify(payload),
})

export const updateTrapApi = (trapId, payload) => apiRequest(`/traps/${trapId}`, {
  method: 'PATCH',
  body: JSON.stringify(payload),
})

export const deleteTrapApi = (trapId) => apiRequest(`/traps/${trapId}`, {
  method: 'DELETE',
})

export const createTrapQrApi = (trapId) => apiRequest(`/traps/${trapId}/qr`, {
  method: 'POST',
})
