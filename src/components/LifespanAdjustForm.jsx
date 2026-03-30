export default function LifespanAdjustForm({ onSubmit }) {
  return (
    <form
      className="grid gap-3 md:grid-cols-3"
      onSubmit={(e) => {
        e.preventDefault()
        const formData = new FormData(e.currentTarget)
        onSubmit({
          change_type: formData.get('change_type'),
          amount: Number(formData.get('amount')),
          reason: formData.get('reason'),
        })
      }}
    >
      <select name="change_type" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white">
        <option value="increase">增加阳寿</option>
        <option value="decrease">扣减阳寿</option>
        <option value="set">直接设定</option>
      </select>
      <input name="amount" type="number" min="0" defaultValue="1" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
      <input name="reason" placeholder="原因" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
      <div className="md:col-span-3 flex justify-end">
        <button type="submit" className="rounded-xl bg-cyan-600 px-4 py-2 text-sm font-medium text-white">执行阳寿调整</button>
      </div>
    </form>
  )
}
