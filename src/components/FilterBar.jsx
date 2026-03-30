const STATUS_OPTIONS = ['全部', '在世', '阳寿已尽', '已入轮回', '滞留人间', '魂魄消散']

export default function FilterBar({ filters, onChange, onSearch, onReset }) {
  return (
    <div className="grid gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 md:grid-cols-6">
      <input className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none" placeholder="姓名" value={filters.name} onChange={(e) => onChange('name', e.target.value)} />
      <input className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none" placeholder="魂魄编号" value={filters.soul_code} onChange={(e) => onChange('soul_code', e.target.value)} />
      <select className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none" value={filters.life_status} onChange={(e) => onChange('life_status', e.target.value)}>
        {STATUS_OPTIONS.map((item) => <option key={item} value={item === '全部' ? '' : item}>{item}</option>)}
      </select>
      <input className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none" placeholder="种族" value={filters.species} onChange={(e) => onChange('species', e.target.value)} />
      <input className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none" placeholder="地域" value={filters.current_region} onChange={(e) => onChange('current_region', e.target.value)} />
      <div className="flex gap-2">
        <button className="flex-1 rounded-xl bg-cyan-600 px-3 py-2 text-sm font-medium text-white" onClick={onSearch}>查询</button>
        <button className="flex-1 rounded-xl border border-slate-700 px-3 py-2 text-sm text-slate-300" onClick={onReset}>重置</button>
      </div>
    </div>
  )
}
