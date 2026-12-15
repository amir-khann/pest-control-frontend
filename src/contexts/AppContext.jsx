import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { defaultState } from '../data/demoData'
import {
  createInspectionApi,
  createFloorInspectionsApi,
  createTrapApi,
  getBuildingsApi,
  getClientsApi,
  getFloorPlansApi,
  getFloorsApi,
  getInspectionsApi,
  getSitesApi,
  getTasksApi,
  getTrapsApi,
  getUsersApi,
  loginApi,
  subscribeApiLoading,
} from '../services/api'

const STORAGE_KEY = 'rbs-pest-control-state'
const AUTH_KEY = 'rbs-pest-control-auth'
const allowLocalAuthFallback = import.meta.env.VITE_ALLOW_LOCAL_AUTH_FALLBACK === 'true'

const AppContext = createContext(null)

const getPersistableState = (state) => ({
  ...state,
  floorPlans: (state.floorPlans || []).map((plan) => ({ ...plan, image: '' })),
  inspections: (state.inspections || []).map((inspection) => ({
    ...inspection,
    beforePhoto: '',
    afterPhoto: '',
  })),
})

const persistState = (state) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(getPersistableState(state)))
  } catch (error) {
    console.warn('Unable to persist app state in localStorage.', error)
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Storage may be unavailable in private or restricted browser contexts.
    }
  }
}

const loadSavedState = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? JSON.parse(stored) : defaultState
  } catch {
    return defaultState
  }
}

const loadSavedAuth = () => {
  try {
    const stored = localStorage.getItem(AUTH_KEY)
    return stored ? JSON.parse(stored) : null
  } catch {
    return null
  }
}

export const AppProvider = ({ children }) => {
  const [appState, setAppState] = useState(loadSavedState)
  const [currentUser, setCurrentUser] = useState(loadSavedAuth)
  const [apiLoading, setApiLoading] = useState(false)

  useEffect(() => {
    const unsubscribe = subscribeApiLoading(setApiLoading)
    return unsubscribe
  }, [])

  const hydrateStateFromApi = async (role) => {
    const [clientsRes, sitesRes, buildingsRes, floorsRes, trapsRes, inspectionsRes, tasksRes, floorPlansRes, usersRes] = await Promise.allSettled([
      getClientsApi(),
      getSitesApi(),
      getBuildingsApi(),
      getFloorsApi(),
      getTrapsApi(),
      getInspectionsApi(),
      getTasksApi(),
      getFloorPlansApi(),
      role === 'admin' ? getUsersApi() : Promise.resolve([]),
    ])

    setAppState((prev) => ({
      ...prev,
      clients: clientsRes.status === 'fulfilled' ? clientsRes.value : prev.clients,
      sites: sitesRes.status === 'fulfilled' ? sitesRes.value : prev.sites,
      buildings: buildingsRes.status === 'fulfilled' ? buildingsRes.value : prev.buildings,
      floors: floorsRes.status === 'fulfilled' ? floorsRes.value : prev.floors,
      rbsBoxes: trapsRes.status === 'fulfilled' ? trapsRes.value : prev.rbsBoxes,
      inspections: inspectionsRes.status === 'fulfilled' ? inspectionsRes.value : prev.inspections,
      tasks: tasksRes.status === 'fulfilled' ? tasksRes.value : prev.tasks,
      floorPlans: floorPlansRes.status === 'fulfilled' ? floorPlansRes.value : prev.floorPlans,
      users: usersRes.status === 'fulfilled' ? usersRes.value : prev.users,
    }))
  }

  useEffect(() => {
    persistState(appState)
  }, [appState])

  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem(AUTH_KEY, JSON.stringify(currentUser))
      } else {
        localStorage.removeItem(AUTH_KEY)
      }
    } catch (error) {
      console.warn('Unable to persist authentication state in localStorage.', error)
    }
  }, [currentUser])

  const login = async (email, password) => {
    try {
      const response = await loginApi(email, password)
      localStorage.setItem('rbs-pest-control-token', response.token)
      setCurrentUser(response.user)
      await hydrateStateFromApi(response.user.role)
      return { success: true, message: 'Welcome back.', role: response.user.role }
    } catch (apiError) {
      if (!allowLocalAuthFallback) {
        return { success: false, message: apiError.message || 'Unable to reach API server.' }
      }

      const account = appState.users.find(
        (user) => user.email.toLowerCase() === email.toLowerCase() && user.password === password,
      )

      if (!account) return { success: false, message: apiError.message || 'Invalid email or password.' }
      if (account.accountStatus !== 'active') return { success: false, message: 'This account is inactive.' }

      setCurrentUser({
        id: account.id,
        fullName: account.fullName,
        email: account.email,
        role: account.role,
        assignedBuildings: account.assignedBuildings || [],
        assignedClients: account.assignedClients || [],
      })

      return { success: true, message: 'Welcome back.', role: account.role }
    }
  }

  const logout = () => {
    localStorage.removeItem('rbs-pest-control-token')
    setCurrentUser(null)
  }

  useEffect(() => {
    const token = localStorage.getItem('rbs-pest-control-token')
    if (!token || !currentUser) return
    hydrateStateFromApi(currentUser.role)
  }, [currentUser])

  const addInspection = async (inspectionData) => {
    try {
      const createdInspection = await createInspectionApi(inspectionData)
      setAppState((prev) => ({
        ...prev,
        inspections: [createdInspection, ...prev.inspections],
      }))

      return { success: true, inspection: createdInspection, message: 'Inspection submitted successfully.' }
    } catch (error) {
      return { success: false, message: error.message || 'Unable to submit inspection.' }
    }
  }

  const addFloorInspections = async (inspectionData) => {
    try {
      const response = await createFloorInspectionsApi(inspectionData)
      const createdInspections = response.inspections || []
      setAppState((prev) => ({
        ...prev,
        inspections: [...createdInspections, ...prev.inspections],
      }))
      return { success: true, inspections: createdInspections, message: `Inspection recorded for ${createdInspections.length} devices.` }
    } catch (error) {
      return { success: false, message: error.message || 'Unable to submit floor inspection.' }
    }
  }

  const addTechnician = (technicianData) => {
    const exists = appState.users.some((user) => user.email.toLowerCase() === technicianData.email.toLowerCase())
    if (exists) {
      return { success: false, message: 'A technician with this email already exists.' }
    }

    const newTech = {
      id: `tech-${Date.now()}`,
      fullName: technicianData.fullName,
      email: technicianData.email,
      password: technicianData.password || 'tech123',
      role: 'technician',
      assignedBuildings: technicianData.assignedBuildings || [],
      accountStatus: technicianData.accountStatus || 'active',
      createdAt: new Date().toISOString(),
    }

    setAppState((prev) => ({
      ...prev,
      users: [...prev.users, newTech],
    }))

    return { success: true, message: 'Technician account created.' }
  }

  const addRbs = async (rbsData) => {
    const duplicate = appState.rbsBoxes.some(
      (rbs) =>
        rbs.buildingId === rbsData.buildingId &&
        rbs.floorId === rbsData.floorId &&
        rbs.rbsCode.trim().toUpperCase() === rbsData.rbsCode.trim().toUpperCase(),
    )

    if (duplicate) {
      return { success: false, message: 'This RBS code already exists on the selected floor.' }
    }

    try {
      const trap = await createTrapApi({
        buildingId: rbsData.buildingId,
        floorId: rbsData.floorId,
        rbsCode: rbsData.rbsCode.trim().toUpperCase(),
        installationDate: rbsData.installationDate,
      })

      setAppState((prev) => ({
        ...prev,
        rbsBoxes: [trap, ...prev.rbsBoxes],
      }))

      return { success: true, message: 'RBS station installed successfully.', rbs: trap }
    } catch (error) {
      return { success: false, message: error.message || 'Unable to install RBS station.' }
    }
  }

  const updateRbs = (rbsId, updates) => {
    setAppState((prev) => ({
      ...prev,
      rbsBoxes: prev.rbsBoxes.map((rbs) => (rbs.id === rbsId ? { ...rbs, ...updates, updatedAt: new Date().toISOString() } : rbs)),
    }))
  }

  const addTask = (taskData) => {
    const payload = {
      ...taskData,
      id: `task-${Date.now()}`,
      status: taskData.status || 'Planned',
      createdAt: new Date().toISOString(),
    }
    setAppState((prev) => ({ ...prev, tasks: [payload, ...prev.tasks] }))
    return payload
  }

  const updateTask = (taskId, updates) => {
    setAppState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => (task.id === taskId ? { ...task, ...updates } : task)),
    }))
  }

  const addClient = (clientData) => {
    const payload = {
      id: `client-${Date.now()}`,
      name: clientData.name,
      code: clientData.code,
      status: clientData.status || 'active',
      createdAt: new Date().toISOString(),
    }
    setAppState((prev) => ({ ...prev, clients: [...prev.clients, payload] }))
    return payload
  }

  const addSite = (siteData) => {
    const payload = {
      id: `site-${Date.now()}`,
      clientId: siteData.clientId,
      name: siteData.name,
      code: siteData.code,
      status: 'active',
      createdAt: new Date().toISOString(),
    }
    setAppState((prev) => ({ ...prev, sites: [...prev.sites, payload] }))
    return payload
  }

  const deleteRbs = (rbsId) => {
    setAppState((prev) => ({
      ...prev,
      rbsBoxes: prev.rbsBoxes.filter((rbs) => rbs.id !== rbsId),
      inspections: prev.inspections.filter((inspection) => inspection.rbsId !== rbsId),
    }))
  }

  const value = useMemo(
    () => ({
      appState,
      currentUser,
      login,
      logout,
      addInspection,
      addFloorInspections,
      addTechnician,
      addRbs,
      updateRbs,
      addTask,
      updateTask,
      addClient,
      addSite,
      deleteRbs,
      setAppState,
      apiLoading,
    }),
    [appState, currentUser, apiLoading],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export const useApp = () => {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp must be used within AppProvider')
  }
  return context
}
