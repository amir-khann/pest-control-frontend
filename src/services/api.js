const rawApiBaseUrl = import.meta.env.VITE_API_URL?.trim()
const API_BASE_URL = rawApiBaseUrl
  ? `${rawApiBaseUrl.replace(/\/+$/, '').replace(/\/api$/, '')}/api`
  : '/api'

const getToken = () => localStorage.getItem('rbs-pest-control-token')

export const apiRequest = async (path, options = {}) => {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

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
}

export const loginApi = (email, password) => apiRequest('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ email, password }),
})

export const getDashboardApi = () => apiRequest('/dashboard')
export const getClientsApi = () => apiRequest('/clients')
export const getSitesApi = () => apiRequest('/sites')
export const getBuildingsApi = () => apiRequest('/buildings')
export const getFloorsApi = () => apiRequest('/floors')
export const getTrapsApi = () => apiRequest('/traps')
export const getInspectionsApi = () => apiRequest('/inspections')
export const getTasksApi = () => apiRequest('/tasks')
export const getFloorPlansApi = () => apiRequest('/floor-plans')
export const getUsersApi = () => apiRequest('/users')
