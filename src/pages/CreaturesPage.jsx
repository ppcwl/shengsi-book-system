import { useEffect, useMemo, useState } from 'react'
import Header from '../components/Header'
import FilterBar from '../components/FilterBar'
import DataTable from '../components/DataTable'
import CreatureForm from '../components/CreatureForm'
import { soulApi } from '../api/client'

const EMPTY_FILTERS = {
  name: '',
  soul_code: '',
  life_status: '',
  species: '',
  current_region: '',
}

export default function CreaturesPage({ user }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [rows, setRows] = useState([])
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20 })
  const [error, setError] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [editing, setEditing] = useState(null)
  const [importText, setImportText] = useState('')

  async function load(params = {}) {
    try {
      const res = await soulApi.list({ ...filters, ...params })
      setRows(res.rows)
      setPagination({ total: res.total, page: res.page, limit: res.limit })
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const columns = useMemo(() => [
    { key: 'soul_code', title: '魂魄编号' },
    { key: 'name', title: '姓名' },
    { key: 'species', title: '种族' },
    { key: 'life_status', title: '状态' },
    { key: 'remaining_lifespan', title: '剩余阳寿' },
    { key: 'moral_judgement', title: '善恶判定' },
    {
      key: 'is_locked',
      title: '锁魂',
      render: (value) => value ? <span className="rounded-full bg-amber-500/20 px-2 py-1 text-xs text-amber-300">已锁定</span> : '否',
    },
    {
      key: 'action',
      title: '操作',
      render: (_, row) => user.role_code === 'VIEWER'
        ? <span className="text-slate-500">只读</span>
        : <button className="rounded-lg border border-slate-700 px-2 py-1 text-xs text-cyan-300" onClick={(e) => { e.stopPropagation(); setEditing(row) }}>编辑</button>,
    },
  ], [user.role_code])

  async function handleCreate(payload) {
    try {
      await soulApi.create(payload)
      setShowCreate(false)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleUpdate(payload) {
    try {
      await soulApi.update(editing.id, payload)
      setEditing(null)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleImport() {
    try {
      const parsed = JSON.parse(importText)
      await soulApi.import({ data: parsed, format: 'json' })
      setImportText('')
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleExport(format) {
    const blob = await soulApi.export(format)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `souls.${format === 'csv' ? 'csv' : 'json'}`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <Header
        title="生灵信息管理"
        description="录入并维护三界生灵基础信息，支持搜索筛选、善恶判定、批量导入导出和阳寿状态总览。"
        extra={user.role_code !== 'VIEWER' ? <button className="rounded-xl bg-cyan-600 px-4 py-2 text-sm font-medium text-white" onClick={() => setShowCreate(true)}>新增生灵</button> : null}
      />
      {error ? <div className="mb-4 rounded-2xl border border-rose-800 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">{error}</div> : null}
      <FilterBar
        filters={filters}
        onChange={(key, value) => setFilters((prev) => ({ ...prev, [key]: value }))}
        onSearch={() => load({ page: 1 })}
        onReset={() => {
          setFilters(EMPTY_FILTERS)
          setTimeout(() => load(EMPTY_FILTERS), 0)
        }}
      />
      <div className="mt-4 flex flex-wrap gap-3">
        <button className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300" onClick={() => handleExport('json')}>导出 JSON</button>
        <button className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300" onClick={() => handleExport('csv')}>导出 CSV</button>
      </div>
      {user.role_code !== 'VIEWER' ? (
        <section className="mt-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
          <div className="mb-2 text-sm font-medium text-white">批量导入 JSON</div>
          <textarea value={importText} onChange={(e) => setImportText(e.target.value)} rows="5" className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none" placeholder='粘贴 JSON 数组，例如 [{"soul_code":"SOUL-9999",...}]' />
          <div className="mt-3 flex justify-end">
            <button className="rounded-xl bg-cyan-600 px-4 py-2 text-sm font-medium text-white" onClick={handleImport}>执行导入</button>
          </div>
        </section>
      ) : null}
      <div className="mt-4">
        <DataTable columns={columns} rows={rows} emptyText="暂无生灵数据" />
      </div>
      <div className="mt-3 text-sm text-slate-500">共 {pagination.total} 条记录</div>

      {(showCreate || editing) ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="w-full max-w-4xl rounded-3xl border border-slate-800 bg-slate-900 p-6">
            <h3 className="mb-4 text-lg font-semibold text-white">{editing ? '编辑生灵' : '新增生灵'}</h3>
            <CreatureForm
              initialValue={editing || undefined}
              submitText={editing ? '保存修改' : '创建生灵'}
              onCancel={() => {
                setShowCreate(false)
                setEditing(null)
              }}
              onSubmit={editing ? handleUpdate : handleCreate}
            />
          </div>
        </div>
      ) : null}
    </div>
  )
}
