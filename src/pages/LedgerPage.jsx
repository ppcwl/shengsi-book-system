import { useEffect, useMemo, useState } from 'react'
import Header from '../components/Header'
import DataTable from '../components/DataTable'
import LifespanAdjustForm from '../components/LifespanAdjustForm'
import ConfirmDialog from '../components/ConfirmDialog'
import { soulApi } from '../api/client'

export default function LedgerPage({ user }) {
  const [souls, setSouls] = useState([])
  const [selectedSoul, setSelectedSoul] = useState(null)
  const [history, setHistory] = useState({ lifespanChanges: [], deathEvents: [] })
  const [error, setError] = useState('')
  const [confirmAction, setConfirmAction] = useState(null)

  async function load() {
    try {
      const res = await soulApi.list({ limit: 100 })
      setSouls(res.rows)
      if (!selectedSoul && res.rows[0]) {
        setSelectedSoul(res.rows[0])
      }
    } catch (err) {
      setError(err.message)
    }
  }

  async function loadHistory(id) {
    try {
      const res = await soulApi.history(id)
      setHistory(res)
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    load()
  }, [])

  useEffect(() => {
    if (selectedSoul?.id) {
      loadHistory(selectedSoul.id)
    }
  }, [selectedSoul?.id])

  const soulColumns = useMemo(() => [
    { key: 'soul_code', title: '魂魄编号' },
    { key: 'name', title: '姓名' },
    { key: 'life_status', title: '状态' },
    { key: 'remaining_lifespan', title: '阳寿' },
  ], [])

  async function handleRefreshSelected() {
    await load()
    if (selectedSoul?.id) {
      const soul = await soulApi.detail(selectedSoul.id)
      setSelectedSoul(soul)
      await loadHistory(soul.id)
    }
  }

  async function handleAdjust(payload) {
    try {
      await soulApi.adjustLifespan(selectedSoul.id, payload)
      await handleRefreshSelected()
    } catch (err) {
      setError(err.message)
    }
  }

  async function executeConfirmAction() {
    if (!confirmAction) return
    try {
      await confirmAction.run()
      await handleRefreshSelected()
    } catch (err) {
      setError(err.message)
    } finally {
      setConfirmAction(null)
    }
  }

  return (
    <div>
      <Header title="生死簿核心操作" description="执行阳寿增减、阳寿已尽、勾魂、锁魂与善恶重判，并查看所有不可删除的历史记录。" />
      {error ? <div className="mb-4 rounded-2xl border border-rose-800 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">{error}</div> : null}
      <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <div>
          <DataTable columns={soulColumns} rows={souls} onRowClick={setSelectedSoul} selectedRowId={selectedSoul?.id} emptyText="暂无可操作生灵" />
        </div>
        <div className="space-y-4">
          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
            <div className="text-lg font-semibold text-white">当前选中</div>
            {selectedSoul ? (
              <div className="mt-3 grid gap-3 md:grid-cols-2 text-sm text-slate-300">
                <div>姓名：{selectedSoul.name}</div>
                <div>魂魄编号：{selectedSoul.soul_code}</div>
                <div>状态：{selectedSoul.life_status}</div>
                <div>剩余阳寿：{selectedSoul.remaining_lifespan}</div>
                <div>善德：{selectedSoul.virtue_points}</div>
                <div>恶业：{selectedSoul.sin_points}</div>
                <div>善恶判定：{selectedSoul.moral_judgement}</div>
                <div>锁魂状态：{selectedSoul.is_locked ? '已锁定' : '未锁定'}</div>
              </div>
            ) : <div className="mt-3 text-sm text-slate-500">请先选择生灵</div>}
          </section>

          {selectedSoul ? (
            <>
              {user.role_code !== 'VIEWER' && user.role_code !== 'REAPER' ? (
                <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
                  <div className="mb-3 text-base font-semibold text-white">阳寿调整</div>
                  <LifespanAdjustForm onSubmit={handleAdjust} />
                </section>
              ) : null}

              <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
                <div className="mb-3 text-base font-semibold text-white">敏感操作</div>
                <div className="flex flex-wrap gap-3">
                  {user.role_code !== 'VIEWER' && user.role_code !== 'REAPER' ? (
                    <>
                      <button className="rounded-xl bg-amber-600 px-4 py-2 text-sm text-white" onClick={() => setConfirmAction({ title: '标记阳寿已尽', description: `确认将 ${selectedSoul.name} 标记为阳寿已尽？`, run: () => soulApi.markExpired(selectedSoul.id, { reason: '判官裁定阳寿已尽' }) })}>标记阳寿已尽</button>
                      <button className="rounded-xl bg-violet-600 px-4 py-2 text-sm text-white" onClick={() => setConfirmAction({ title: selectedSoul.is_locked ? '解除锁魂' : '锁定魂魄', description: selectedSoul.is_locked ? `确认解除 ${selectedSoul.name} 的锁魂状态？` : `确认锁定 ${selectedSoul.name}，防止篡改？`, run: () => selectedSoul.is_locked ? soulApi.unlock(selectedSoul.id) : soulApi.lock(selectedSoul.id, { reason: '判官手动锁魂' }) })}>{selectedSoul.is_locked ? '解锁魂魄' : '锁定魂魄'}</button>
                      <button className="rounded-xl bg-sky-600 px-4 py-2 text-sm text-white" onClick={async () => {
                        const virtue = prompt('请输入新的善德值', selectedSoul.virtue_points)
                        const sin = prompt('请输入新的恶业值', selectedSoul.sin_points)
                        if (virtue == null || sin == null) return
                        try {
                          await soulApi.updateMoral(selectedSoul.id, { virtue_points: Number(virtue), sin_points: Number(sin) })
                          await handleRefreshSelected()
                        } catch (err) {
                          setError(err.message)
                        }
                      }}>善恶重判</button>
                    </>
                  ) : null}
                  {user.role_code !== 'VIEWER' ? (
                    <button className="rounded-xl bg-rose-600 px-4 py-2 text-sm text-white" onClick={() => setConfirmAction({ title: '执行勾魂', description: `确认对 ${selectedSoul.name} 执行勾魂，并将其加入轮回队列？`, run: () => soulApi.summon(selectedSoul.id, { reason: '地府例行勾魂' }) })}>执行勾魂</button>
                  ) : null}
                </div>
              </section>

              <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
                <div className="text-base font-semibold text-white">历史记录回溯</div>
                <div className="mt-3 grid gap-4 lg:grid-cols-2">
                  <div>
                    <div className="mb-2 text-sm font-medium text-slate-300">阳寿变更日志</div>
                    <div className="space-y-2 text-sm text-slate-400">
                      {history.lifespanChanges?.length ? history.lifespanChanges.map((item) => (
                        <div key={item.id} className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                          <div>{item.change_type} {item.amount} 年</div>
                          <div>前后：{item.before_value} → {item.after_value}</div>
                          <div>原因：{item.reason}</div>
                          <div>操作人：{item.operator_name} · {item.created_at}</div>
                        </div>
                      )) : <div className="text-slate-500">暂无阳寿记录</div>}
                    </div>
                  </div>
                  <div>
                    <div className="mb-2 text-sm font-medium text-slate-300">生死事件日志</div>
                    <div className="space-y-2 text-sm text-slate-400">
                      {history.deathEvents?.length ? history.deathEvents.map((item) => (
                        <div key={item.id} className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                          <div>{item.event_type} · {item.from_status || '未知'} → {item.to_status}</div>
                          <div>原因：{item.reason}</div>
                          <div>操作人：{item.operator_name} · {item.created_at}</div>
                        </div>
                      )) : <div className="text-slate-500">暂无生死事件</div>}
                    </div>
                  </div>
                </div>
              </section>
            </>
          ) : null}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.title}
        description={confirmAction?.description}
        confirmText="确认执行"
        onCancel={() => setConfirmAction(null)}
        onConfirm={executeConfirmAction}
      />
    </div>
  )
}
