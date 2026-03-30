export default function ChartPanel({ title, data = [] }) {
  const max = Math.max(...data.map((item) => item.value), 1)

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
      <h3 className="mb-4 text-base font-semibold text-white">{title}</h3>
      <div className="space-y-3">
        {data.length ? data.map((item) => (
          <div key={item.label}>
            <div className="mb-1 flex justify-between text-sm text-slate-300">
              <span>{item.label}</span>
              <span>{item.value}</span>
            </div>
            <div className="h-2 rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-cyan-500"
                style={{ width: `${(item.value / max) * 100}%` }}
              />
            </div>
          </div>
        )) : <div className="text-sm text-slate-500">暂无数据</div>}
      </div>
    </section>
  )
}
