import { useState } from 'react'

const DEMO_USERS = [
  { username: 'yama', role: '阎王' },
  { username: 'judge', role: '判官' },
  { username: 'reaper', role: '阴差' },
  { username: 'viewer', role: '只读查看员' },
]

export default function LoginPage({ onLogin }) {
  const [form, setForm] = useState({ username: 'yama', password: '123456' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await onLogin(form)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 text-white">
      <div className="grid w-full max-w-5xl gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-8">
          <div className="inline-flex rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-1 text-xs tracking-[0.3em] text-cyan-300">
            NETHER ADMIN SYSTEM
          </div>
          <h1 className="mt-6 text-4xl font-bold">生死簿管理系统</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">
            面向玄幻题材的三界后台管理系统，可管理阳寿、生死状态、轮回分配、善恶判定、判官与阴差操作日志，支持本地 SQLite 持久化与角色权限控制。
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {DEMO_USERS.map((item) => (
              <div key={item.username} className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                <div className="text-sm font-medium text-white">{item.username}</div>
                <div className="mt-1 text-xs text-slate-400">角色：{item.role}</div>
                <button
                  type="button"
                  className="mt-3 rounded-xl border border-slate-700 px-3 py-1 text-xs text-slate-300 hover:border-cyan-500 hover:text-cyan-300"
                  onClick={() => setForm({ username: item.username, password: '123456' })}
                >
                  使用该账号
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-slate-800 bg-slate-900 p-8 shadow-2xl shadow-slate-950/40">
          <h2 className="text-2xl font-semibold">登录地府后台</h2>
          <p className="mt-2 text-sm text-slate-400">默认演示密码均为 123456</p>
          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            <div>
              <label className="mb-2 block text-sm text-slate-300">用户名</label>
              <input
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-500"
                value={form.username}
                onChange={(e) => setForm((prev) => ({ ...prev, username: e.target.value }))}
                placeholder="请输入用户名"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm text-slate-300">密码</label>
              <input
                type="password"
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-500"
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                placeholder="请输入密码"
              />
            </div>
            {error ? <div className="rounded-2xl border border-rose-800 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">{error}</div> : null}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-cyan-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-cyan-500 disabled:opacity-60"
            >
              {loading ? '登录中...' : '进入生死簿'}
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}
