import { useContext } from 'react'
import { AuthCtx } from '../App'

const NAV = [
  { key: 'dashboard', label: '仪表盘' },
  { key: 'creatures', label: '生灵管理' },
  { key: 'ledger', label: '生死簿' },
  { key: 'reincarnation', label: '轮回管理' },
  { key: 'users', label: '账号权限', adminOnly: true },
  { key: 'logs', label: '操作日志' },
]

export default function Layout({ activePage, onNav, children }) {
  const { user, handleLogout } = useContext(AuthCtx)

  return (
    <div className="flex h-screen overflow-hidden bg-slate-950 text-white">
      {/* 侧边栏 */}
      <aside className="flex w-48 shrink-0 flex-col border-r border-slate-800 bg-slate-950 py-6">
        <div className="px-5 pb-6">
          <h1 className="text-sm font-bold tracking-widest text-cyan-400">生死簿</h1>
          <p className="mt-1 text-xs text-slate-500">三界生灵管理系统</p>
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {NAV
            .filter((item) => !item.adminOnly || user?.role_code === 'YAMA')
            .map((item) => (
              <button
                key={item.key}
                onClick={() => onNav(item.key)}
                className={`w-full rounded-xl px-3 py-2 text-left text-sm ${
                  activePage === item.key
                    ? 'bg-cyan-600 font-medium text-white'
                    : 'text-slate-400 hover:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            ))}
        </nav>
        <div className="px-4 pt-4 text-xs text-slate-500">
          <div className="truncate font-semibold text-slate-300">{user?.display_name}</div>
          <div className="mt-1 truncate">{user?.role_name}</div>
          <button onClick={handleLogout} className="mt-3 w-full rounded-xl border border-slate-700 py-1.5 text-xs text-slate-400 hover:text-white">
            退出登录
          </button>
        </div>
      </aside>
      {/* 主内容区 */}
      <main className="flex flex-1 flex-col overflow-y-auto">{children}</main>
    </div>
  )
}
