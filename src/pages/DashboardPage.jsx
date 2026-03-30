import { useEffect, useState } from 'react'
import Header from '../components/Header'
import StatCard from '../components/StatCard'
import ChartPanel from '../components/ChartPanel'
import { statsApi } from '../api/client'

export default function DashboardPage() {
  const [overview, setOverview] = useState(null)
  const [charts, setCharts] = useState(null)
  const [error, setError] = useState('')

  async function load() {
    try {
      const [overviewData, chartsData] = await Promise.all([statsApi.overview(), statsApi.charts()])
      setOverview(overviewData)
      setCharts(chartsData)
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    load()
  }, [])

  return (
    <div>
      <Header
        title="三界总览"
        description="查看当前生灵总数、近期阳寿已尽人数、轮回队列与善恶分布，快速掌握地府运转状态。"
      />
      {error ? <div className="mb-4 rounded-2xl border border-rose-800 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">{error}</div> : null}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard title="当世生灵总数" value={overview?.totalSouls ?? '-'} hint="souls 全量记录" />
        <StatCard title="仍在世数量" value={overview?.aliveSouls ?? '-'} hint="life_status = 在世" />
        <StatCard title="近 7 日阳寿已尽" value={overview?.expiredRecent ?? '-'} hint="近期异动观察" />
        <StatCard title="轮回待处理" value={overview?.queueCount ?? '-'} hint="队列未完成条目" />
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard title="已锁魂魄" value={overview?.lockedCount ?? '-'} hint="锁魂防篡改" />
      </div>
      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <ChartPanel title="生死状态分布" data={charts?.statusDist || []} />
        <ChartPanel title="善恶判定分布" data={charts?.moralDist || []} />
        <ChartPanel title="净善恶值分层" data={charts?.netScoreDist || []} />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <ChartPanel title="轮回队列道别分布" data={charts?.realmDist || []} />
      </div>
    </div>
  )
}
