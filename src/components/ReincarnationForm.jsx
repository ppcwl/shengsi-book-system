const REALMS = ['人道', '畜生道', '饿鬼道', '天道', '阿修罗道', '地狱道']

export default function ReincarnationForm({ onSubmit }) {
  return (
    <form
      className="grid gap-3 md:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault()
        const formData = new FormData(e.currentTarget)
        onSubmit({
          target_realm: formData.get('target_realm'),
          next_identity: formData.get('next_identity'),
          next_birth_place: formData.get('next_birth_place'),
          next_initial_lifespan: Number(formData.get('next_initial_lifespan')),
          notes: formData.get('notes'),
        })
      }}
    >
      <select name="target_realm" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white">
        {REALMS.map((item) => <option key={item} value={item}>{item}</option>)}
      </select>
      <input name="next_identity" placeholder="下一任身份" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
      <input name="next_birth_place" placeholder="出生地" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
      <input name="next_initial_lifespan" type="number" min="1" defaultValue="60" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
      <textarea name="notes" placeholder="判词 / 备注" className="md:col-span-2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white" rows="3" />
      <div className="md:col-span-2 flex justify-end">
        <button type="submit" className="rounded-xl bg-cyan-600 px-4 py-2 text-sm font-medium text-white">分配轮回</button>
      </div>
    </form>
  )
}
