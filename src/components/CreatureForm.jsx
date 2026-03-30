const DEFAULT_FORM = {
  soul_code: '',
  name: '',
  species: '',
  gender: '男',
  age: 0,
  birth_place: '',
  identity_title: '',
  current_region: '',
  life_status: '在世',
  initial_lifespan: 60,
  remaining_lifespan: 60,
  virtue_points: 0,
  sin_points: 0,
}

export default function CreatureForm({ initialValue = DEFAULT_FORM, onSubmit, onCancel, submitText = '保存' }) {
  const form = {
    ...DEFAULT_FORM,
    ...initialValue,
  }

  function handleSubmit(event) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const payload = Object.fromEntries(formData.entries())
    payload.age = Number(payload.age)
    payload.initial_lifespan = Number(payload.initial_lifespan)
    payload.remaining_lifespan = Number(payload.remaining_lifespan)
    payload.virtue_points = Number(payload.virtue_points)
    payload.sin_points = Number(payload.sin_points)
    onSubmit(payload)
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-3 md:grid-cols-2">
      {[
        ['soul_code', '魂魄编号'],
        ['name', '姓名'],
        ['species', '种族'],
        ['gender', '性别'],
        ['age', '年龄'],
        ['birth_place', '出生地'],
        ['identity_title', '身份'],
        ['current_region', '地域'],
        ['life_status', '生死状态'],
        ['initial_lifespan', '初始阳寿'],
        ['remaining_lifespan', '剩余阳寿'],
        ['virtue_points', '善德'],
        ['sin_points', '恶业'],
      ].map(([key, label]) => (
        <label key={key} className="text-sm text-slate-300">
          <span className="mb-1 block">{label}</span>
          <input
            name={key}
            defaultValue={form[key]}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none focus:border-cyan-500"
          />
        </label>
      ))}
      <div className="md:col-span-2 flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300">取消</button>
        <button type="submit" className="rounded-xl bg-cyan-600 px-4 py-2 text-sm font-medium text-white">{submitText}</button>
      </div>
    </form>
  )
}
