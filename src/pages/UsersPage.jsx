import { useEffect, useMemo, useState } from 'react'
import Header from '../components/Header'
import DataTable from '../components/DataTable'
import ConfirmDialog from '../components/ConfirmDialog'
import { userApi } from '../api/client'

export default function UsersPage({ user }) {
  const [users, setUsers] = useState([])
  const [roles, setRoles] = useState([])
  const [error, setError] = useState('')
  const [form, setForm] = useState({ username: '', password: '123456', display_name: '', role_id: '' })
  const [showCreate, setShowCreate] = useState(false)
  const [confirmDisable, setConfirmDisable] = useState(null)

  async function load() {
    try {
      const [usersData, rolesData] = await Promise.all([userApi.list(), userApi.roles()])
      setUsers(usersData)
      setRoles(rolesData)
      if (rolesData.length && !form.role_id) {
        setForm((prev) => ({ ...prev, role_id: rolesData[0].id }))
      }
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const columns = useMemo(() => [
    { key: 'username', title: '用户名' },
    { key: 'display_name', title: '显示名' },
    { key: 'role_name', title: '角色' },
    { key: 'status', title: '状态', render: (value) => value === 'active' ? <span className="text-green-400">启用</span> : <span className="text-rose-400">禁用</span> },
    { key: 'last_login_at', title: '最近登录' },
    {
      key: 'action',
      title: '操作',
      render: (_, row) => row.id === user.id ? null : (
        <button className="rounded-lg border border-slate-700 px-2 py-1 text-xs text-rose-400" onClick={() => setConfirmDisable(row)}>
          {row.status === 'active' ? '禁用' : '启用'}
        </button>
      ),
    },
  ], [user.id])

  async function handleCreate() {
    try {
      await userApi.create({ ...form, role_id: Number(form.role_id) })
      setShowCreate(false)
      setForm({ username: '', password: '123456', display_name: '', role_id: roles[0]?.id || '' })
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleToggleStatus() {
    if (!confirmDisable) return
    const newStatus = confirmDisable.status === 'active' ? 'disabled' : 'active'
    try {
      await userApi.update(confirmDisable.id, { status: newStatus })
      setConfirmDisable(null)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div>
      <Header title="账号与权限管理" description="仅阎王可新增账号、变更角色、启停账号。所有操作均记入不可删除的审计日志。" extra={
        <button className="rounded-xl bg-cyan-600 px-4 py-2 text-sm font-medium text-white" onClick={() => setShowCreate(true)}>新增账号</button>
      } />
      {error ? <div className="mb-4 rounded-2xl border border-rose-800 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">{error}</div> : null}
      <DataTable columns={columns} rows={users} emptyText="暂无账号数据" />

      {showCreate ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="w-full max-w-lg rounded-3xl border border-slate-800 bg-slate-900 p-6">
            <h3 className="mb-4 text-lg font-semibold text-white">新增账号</h3>
            <div className="space-y-3">
              {[
                ['username', '用户名'],
                ['password', '初始密码'],
                ['display_name', '显示名称'],
              ].map(([key, label]) => (
                <label key={key} className="text-sm text-slate-300">
                  <span className="mb-1 block">{label}</span>
                  <input className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none" value={form[key]} onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))} />
                </label>
              ))}
              <label className="text-sm text-slate-300">
                <span className="mb-1 block">角色</span>
                <select className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white" value={form.role_id} onChange={(e) => setForm((prev) => ({ ...prev, role_id: e.target.value }))}>
                  {roles.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <button className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300" onClick={() => setShowCreate(false)}>取消</button>
              <button className="rounded-xl bg-cyan-600 px-4 py-2 text-sm font-medium text-white" onClick={handleCreate}>创建账号</button>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(confirmDisable)}
        title={confirmDisable?.status === 'active' ? '禁用账号' : '启用账号'}
        description={`确认${confirmDisable?.status === 'active' ? '禁用' : '启用'} ${confirmDisable?.display_name}？`}
        confirmText="确认"
        onCancel={() => setConfirmDisable(null)}
        onConfirm={handleToggleStatus}
      />
    </div>
  )
}
