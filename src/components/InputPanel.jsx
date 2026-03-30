function InputPanel({ mode, onModeChange, form, batchRounds, onBatchRoundsChange, loading, batchProgress, onChange, onClear, onSubmit }) {
  return (
    <section className="flex h-full flex-col rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <div className="mb-6 flex items-center justify-between border-b border-slate-200 pb-4">
        <div className="flex gap-6 text-sm font-semibold text-slate-900">
          <button
            type="button"
            onClick={() => onModeChange('single')}
            className={`pb-3 transition ${mode === 'single' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
          >
            运行一次
          </button>
          <button
            type="button"
            onClick={() => onModeChange('batch')}
            className={`pb-3 transition ${mode === 'batch' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
          >
            批量运行
          </button>
        </div>
        <span className="text-sm text-slate-500">已保存</span>
      </div>

      <div className="space-y-6">
        <div>
          <label className="mb-2 block text-xl font-semibold text-slate-900">role</label>
          <input
            name="role"
            value={form.role}
            onChange={onChange}
            placeholder="请输入人物语气，如老羊洋"
            className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-lg outline-none transition focus:border-blue-500 focus:bg-white"
          />
        </div>

        <div>
          <label className="mb-2 block text-xl font-semibold text-slate-900">number{mode === 'batch' ? '（每轮）' : ''}</label>
          <input
            name="number"
            type="number"
            min="1"
            value={form.number}
            onChange={onChange}
            placeholder="请输入生成数量"
            className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-lg outline-none transition focus:border-blue-500 focus:bg-white"
          />
        </div>

        <div>
          <label className="mb-2 block text-xl font-semibold text-slate-900">site</label>
          <input
            name="site"
            value={form.site}
            onChange={onChange}
            placeholder="请输入场景，如生活"
            className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-lg outline-none transition focus:border-blue-500 focus:bg-white"
          />
        </div>

        {mode === 'batch' && (
          <div>
            <label className="mb-2 block text-xl font-semibold text-slate-900">轮数</label>
            <input
              type="number"
              min="2"
              max="20"
              value={batchRounds}
              onChange={(e) => onBatchRoundsChange(e.target.value)}
              placeholder="运行轮数，如 5"
              className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-lg outline-none transition focus:border-blue-500 focus:bg-white"
            />
            <p className="mt-1 text-sm text-slate-400">共生成 {(parseInt(batchRounds) || 0) * (parseInt(form.number) || 0)} 条数据</p>
          </div>
        )}
      </div>

      {loading && mode === 'batch' && batchProgress && (
        <div className="mt-6">
          <div className="mb-1 flex justify-between text-sm text-slate-500">
            <span>批量进度</span>
            <span>{batchProgress.done} / {batchProgress.total} 轮</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-blue-500 transition-all"
              style={{ width: `${(batchProgress.done / batchProgress.total) * 100}%` }}
            />
          </div>
        </div>
      )}

      <div className="mt-auto flex items-center justify-between pt-8">
        <button
          type="button"
          onClick={onClear}
          className="h-11 rounded-xl border border-slate-200 px-6 text-base text-slate-700 transition hover:bg-slate-50"
        >
          清空
        </button>

        <button
          type="button"
          onClick={onSubmit}
          disabled={loading}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-6 text-base font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
        >
          {loading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              {mode === 'batch' ? '批量生成中' : '生成中'}
            </>
          ) : (
            mode === 'batch' ? '批量运行' : '运行'
          )}
        </button>
      </div>
    </section>
  )
}

export default InputPanel
