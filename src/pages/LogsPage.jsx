import { useContext, useEffect, useMemo, useState } from 'react'
import Header from '../components/Header'
import DataTable from '../components/DataTable'
import { systemApi } from '../api/client'
import { AuthCtx } from '../App'

const MODULE_OPTIONS = ['全部', 'auth', 'souls', 'ledger', 'reincarnation', 'users', 'system']

export default function LogsPage() {
  const { user } = useContext(AuthCtx)
  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [module, setModule] = useState('')
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(null)
  const [backups, setBackups] = useState([])

  async function load(params = {}) {
    try {
      const res = await systemApi.logs({ page, module, limit: 50, ...params })
      setRows(res.rows)
      setTotal(res.total)
      if (user?.role_code === 'YAMA') {
        const backupRows = await systemApi.backupList()
        setBackups(backupRows)
      }
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    load({ page, module })
  }, [page])

  const columns = useMemo(() => [
    { key: 'id', title: '#' },
    { key: 'created_at', title: '时间' },
    { key: 'operator_name', title: '操作人' },
    { key: 'module', title: '模块' },
    { key: 'action', title: '动作' },
    { key: 'target_type', title: '目标类型' },
    { key: 'target_id', title: '目标 ID' },
    {
      key: 'detail_json',
      title: '详情',
      render: (value, row) => (
        <button className="rounded-lg border border-slate-700 px-2 py-1 text-xs text-cyan-300" onClick={() => setExpanded(row)}>查看</button>
      ),
    },
  ], [])

  return (
    <div>
      <Header title="操作日志回溯" description="所有敏感操作自动留存，不可删除。可按模块和操作人筛选。" />
      {error ? <div className="mb-4 rounded-2xl border border-rose-800 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">{error}</div> : null}
      <div className="mb-4 flex flex-wrap gap-3">
        <select className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" value={module} onChange={(e) => setModule(e.target.value)}>
          {MODULE_OPTIONS.map((item) => <option key={item} value={item === '全部' ? '' : item}>{item}</option>)}
        </select>
        <button className="rounded-xl bg-cyan-600 px-4 py-2 text-sm font-medium text-white" onClick={() => load({ page: 1, module })}>查询</button>
      </div>
      <DataTable columns={columns} rows={rows} emptyText="暂无日志数据" />
      {user?.role_code === 'YAMA' ? (
        <section className="mt-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <div className="text-base font-semibold text-white">数据库备份与恢复</div>
              <div className="mt-1 text-sm text-slate-400">阎王可创建本地 SQLite 备份，并从历史备份中恢复。</div>
            </div>
            <button
              className="rounded-xl bg-cyan-600 px-4 py-2 text-sm font-medium text-white"
              onClick={async () => {
                try {
                  await systemApi.backup({ note: '前端手动备份' })
                  await load({ page, module })
                } catch (err) {
                  setError(err.message)
                }
              }}
            >
              创建备份
            </button>
          </div>
          <div className="space-y-2">
            {backups.length ? backups.map((item) => (
              <div key={item.id} className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3 md:flex-row md:items-center md:justify-between">
                <div className="text-sm text-slate-300">
                  <div className="font-medium text-white">{item.file_name}</div>
                  <div className="mt-1 text-xs text-slate-500">{item.created_at} · {item.created_by_name || '未知'} · {item.note || '无备注'}</div>
                </div>
                <button
                  className="rounded-xl border border-amber-600/40 px-3 py-2 text-xs text-amber-300"
                  onClick={async () => {
                    if (!confirm(`确认从备份 ${item.file_name} 恢复数据库？当前数据会被覆盖。`)) return
                    try {
                      await systemApi.restore({ file_name: item.file_name })
                      await load({ page, module })
                    } catch (err) {
                      setError(err.message)
                    }
                  }}
                >
                  恢复此备份
                </button>
              </div>
            )) : <div className="text-sm text-slate-500">暂无备份记录</div>}
          </div>
        </section>
      ) : null}
      <div className="mt-3 flex items-center justify-between text-sm text-slate-500">
        <span>共 {total} 条记录</span>
        <div className="flex gap-3">
          <button disabled={page <= 1} className="rounded-xl border border-slate-700 px-3 py-1 text-slate-300 disabled:opacity-40" onClick={() => setPage((prev) => prev - 1)}>上一页</button>
          <span>第 {page} 页</span>
          <button disabled={rows.length < 50} className="rounded-xl border border-slate-700 px-3 py-1 text-slate-300 disabled:opacity-40" onClick={() => setPage((prev) => prev + 1)}>下一页</button>
        </div>
      </div>

      {expanded ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="w-full max-w-2xl rounded-3xl border border-slate-800 bg-slate-900 p-6">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">日志详情 #{expanded.id}</h3>
              <button className="text-slate-400 hover:text-white" onClick={() => setExpanded(null)}>关闭</button>
            </div>
            <div className="text-xs text-slate-400">{expanded.created_at} · {expanded.operator_name} · {expanded.module}/{expanded.action}</div>
            <pre className="mt-4 max-h-96 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 text-sm text-slate-200">
              {JSON.stringify(JSON.parse(expanded.detail_json), null, 2)}
            </pre>
          </div>
        </div>
      ) : null}
    </div>
  )
}
