const TOKEN_KEY = 'shengsibu-token'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

export async function api(path, options = {}) {
  const token = getToken()
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(path, {
    ...options,
    headers,
  })

  const contentType = response.headers.get('content-type') || ''
  const data = contentType.includes('application/json') ? await response.json() : await response.text()

  if (!response.ok) {
    throw new Error(data?.message || '请求失败')
  }

  return data
}

export const authApi = {
  login: (payload) => api('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => api('/api/auth/logout', { method: 'POST' }),
  me: () => api('/api/auth/me'),
}

export const statsApi = {
  overview: () => api('/api/stats/overview'),
  charts: () => api('/api/stats/charts'),
}

export const soulApi = {
  list: (params = {}) => api(`/api/souls?${new URLSearchParams(params).toString()}`),
  create: (payload) => api('/api/souls', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) => api(`/api/souls/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  detail: (id) => api(`/api/souls/${id}`),
  export: async (format = 'json') => {
    const token = getToken()
    const response = await fetch(`/api/souls/export?format=${format}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!response.ok) throw new Error('导出失败')
    return response.blob()
  },
  import: (payload) => api('/api/souls/import', { method: 'POST', body: JSON.stringify(payload) }),
  history: (id) => api(`/api/souls/${id}/history`),
  adjustLifespan: (id, payload) => api(`/api/souls/${id}/lifespan-adjust`, { method: 'POST', body: JSON.stringify(payload) }),
  lock: (id, payload) => api(`/api/souls/${id}/lock`, { method: 'POST', body: JSON.stringify(payload) }),
  unlock: (id) => api(`/api/souls/${id}/unlock`, { method: 'POST' }),
  markExpired: (id, payload) => api(`/api/souls/${id}/mark-expired`, { method: 'POST', body: JSON.stringify(payload) }),
  summon: (id, payload) => api(`/api/souls/${id}/summon`, { method: 'POST', body: JSON.stringify(payload) }),
  updateMoral: (id, payload) => api(`/api/souls/${id}/moral-update`, { method: 'POST', body: JSON.stringify(payload) }),
}

export const reincarnationApi = {
  queue: () => api('/api/reincarnation/queue'),
  assign: (id, payload) => api(`/api/reincarnation/queue/${id}/assign`, { method: 'POST', body: JSON.stringify(payload) }),
  complete: (id) => api(`/api/reincarnation/queue/${id}/complete`, { method: 'POST' }),
  records: () => api('/api/reincarnation/records'),
}

export const userApi = {
  list: () => api('/api/users'),
  create: (payload) => api('/api/users', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) => api(`/api/users/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  roles: () => api('/api/roles'),
}

export const systemApi = {
  logs: (params = {}) => api(`/api/system/logs?${new URLSearchParams(params).toString()}`),
  backup: (payload) => api('/api/system/backup', { method: 'POST', body: JSON.stringify(payload) }),
  backupList: () => api('/api/system/backup/list'),
  restore: (payload) => api('/api/system/restore', { method: 'POST', body: JSON.stringify(payload) }),
}
