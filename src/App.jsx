import { createContext, useEffect, useState } from 'react'
import { authApi, clearToken, getToken, setToken } from './api/client'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import CreaturesPage from './pages/CreaturesPage'
import LedgerPage from './pages/LedgerPage'
import ReincarnationPage from './pages/ReincarnationPage'
import UsersPage from './pages/UsersPage'
import LogsPage from './pages/LogsPage'

export const AuthCtx = createContext(null)

export default function App() {
  const [user, setUser] = useState(null)
  const [page, setPage] = useState('dashboard')
  const [bootstrapping, setBootstrapping] = useState(true)

  useEffect(() => {
    const token = getToken()
    if (!token) {
      setBootstrapping(false)
      return
    }

    authApi
      .me()
      .then((currentUser) => setUser(currentUser))
      .catch(() => clearToken())
      .finally(() => setBootstrapping(false))
  }, [])

  async function handleLogin(credentials) {
    const res = await authApi.login(credentials)
    setToken(res.token)
    setUser(res.user)
  }

  async function handleLogout() {
    try {
      await authApi.logout()
    } catch {}
    clearToken()
    setUser(null)
  }

  if (bootstrapping) {
    return <div className="flex min-h-screen items-center justify-center bg-slate-950 text-sm text-slate-400">地府卷宗载入中...</div>
  }

  if (!user) {
    return <LoginPage onLogin={handleLogin} />
  }

  const pageMap = {
    dashboard: <DashboardPage />,
    creatures: <CreaturesPage user={user} />,
    ledger: <LedgerPage user={user} />,
    reincarnation: <ReincarnationPage user={user} />,
    users: <UsersPage user={user} />,
    logs: <LogsPage />,
  }

  return (
    <AuthCtx.Provider value={{ user, handleLogout }}>
      <Layout activePage={page} onNav={setPage}>
        <div className="p-6">{pageMap[page] || pageMap.dashboard}</div>
      </Layout>
    </AuthCtx.Provider>
  )
}
