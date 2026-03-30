import { useEffect, useMemo, useState } from 'react'
import Header from '../components/Header'
import DataTable from '../components/DataTable'
import ReincarnationForm from '../components/ReincarnationForm'
import ConfirmDialog from '../components/ConfirmDialog'
import { reincarnationApi } from '../api/client'

export default function ReincarnationPage({ user }) {
  const [queue, setQueue] = useState([])
  const [records, setRecords] = useState([])
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState('')
  const [confirmComplete, setConfirmComplete] = useState(null)

  async function load() {
    try {
      const [queueData, recordsData] = await Promise.all([reincarnationApi.queue(), reincarnationApi.records()])
      setQueue(queueData)
      setRecords(recordsData)
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const queueColumns = useMemo(() => [
    { key: 'soul_code', title: '魂魄编号' },
    { key: 'soul_name', title: '姓名' },
    { key: 'queue_status', title: '状态' },
    { key: 'target_realm', title: '轮回道' },
    { key: 'created_at', title: '入队时间' },
  ], [])

  const recordColumns = useMemo(() => [
    { key: 'soul_name', title: '姓名' },
    { key: 'soul_code', title: '编号' },
    { key: 'realm', title: '轮回道' },
    { key: 'new_identity', title: '新身份' },
    { key: 'new_birth_place', title: '出生地' },
    { key: 'new_initial_lifespan', title: '初始阳寿' },
    { key: 'operator_name', title: '操作人' },
    { key: 'created_at', title: '归档时间' },
  ], [])

  async function handleAssign(payload) {
    if (!selected) return
    try {
      await reincarnationApi.assign(selected.id, payload)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleComplete() {
    if (!confirmComplete) return
    try {
      await reincarnationApi.complete(confirmComplete.id)
      setConfirmComplete(null)
      setSelected(null)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div>
      <Header title="轮回管理" description="查看轮回队列，分配六道去向、下任身份、出生地与初始阳寿，完成后归档历史记录。" />
      {error ? <div className="mb-4 rounded-2xl border border-rose-800 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">{error}</div> : null}
      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <div>
          <div className="mb-2 font-semibold text-white">轮回候选队列</div>
          <DataTable columns={queueColumns} rows={queue.filter((item) => item.queue_status !== 'completed')} onRowClick={setSelected} selectedRowId={selected?.id} emptyText="队列为空" />
        </div>
        <div className="space-y-4">
          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
            <div className="mb-3 text-base font-semibold text-white">
              {selected ? `分配轮回：${selected.soul_name}` : '选择左侧记录后进行分配'}
            </div>
            {selected && user.role_code !== 'VIEWER' && user.role_code !== 'REAPER' ? (
              <div className="space-y-4">
                <ReincarnationForm onSubmit={handleAssign} />
                {selected.queue_status === 'assigned' ? (
                  <button className="w-full rounded-xl bg-cyan-600 py-2 text-sm font-medium text-white" onClick={() => setConfirmComplete(selected)}>
                    完成轮回，归档记录
                  </button>
                ) : null}
              </div>
            ) : selected ? <div className="text-sm text-slate-400">当前角色无法分配轮回</div> : null}
          </section>
        </div>
      </div>

      <div className="mt-6">
        <div className="mb-2 font-semibold text-white">轮回历史归档</div>
        <DataTable columns={recordColumns} rows={records} emptyText="暂无归档记录" />
      </div>

      <ConfirmDialog
        open={Boolean(confirmComplete)}
        title="完成轮回"
        description={`确认将 ${confirmComplete?.soul_name} 的轮回记录归档，魂魄将标记为"已入轮回"？`}
        confirmText="归档确认"
        onCancel={() => setConfirmComplete(null)}
        onConfirm={handleComplete}
      />
    </div>
  )
}
