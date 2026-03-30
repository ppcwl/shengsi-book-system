function ResultTable({ role, results, rawText, onCopy, onDownloadCsv, onDownloadJson }) {
  const replyTitle = role ? `${role}语气回复` : '语气回复'

  return (
    <section className="flex h-full flex-col rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">生成结果</h2>
        <div className="flex items-center gap-3 text-sm text-slate-500">
          <button
            type="button"
            onClick={onCopy}
            className="rounded-lg border border-slate-200 px-3 py-1.5 transition hover:bg-slate-50"
          >
            复制
          </button>
          <button
            type="button"
            onClick={onDownloadCsv}
            className="rounded-lg border border-slate-200 px-3 py-1.5 transition hover:bg-slate-50"
          >
            下载 CSV
          </button>
          <button
            type="button"
            onClick={onDownloadJson}
            className="rounded-lg border border-slate-200 px-3 py-1.5 transition hover:bg-slate-50"
          >
            下载 JSON
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden rounded-2xl border border-slate-200">
        <div className="h-full overflow-auto">
          <table className="min-w-full border-collapse text-left text-sm">
            <thead className="sticky top-0 bg-slate-50 text-slate-700">
              <tr>
                <th className="border-b border-slate-200 px-4 py-3 font-semibold">问题</th>
                <th className="border-b border-slate-200 px-4 py-3 font-semibold">{replyTitle}</th>
                <th className="border-b border-slate-200 px-4 py-3 font-semibold">场景分类</th>
              </tr>
            </thead>
            <tbody>
              {results.length > 0 ? (
                results.map((item, index) => (
                  <tr key={`${item.question}-${index}`} className="align-top text-slate-700 even:bg-slate-50/70">
                    <td className="border-b border-slate-100 px-4 py-3 leading-7">{item.question}</td>
                    <td className="border-b border-slate-100 px-4 py-3 leading-7">{item.reply}</td>
                    <td className="border-b border-slate-100 px-4 py-3 leading-7">{item.category}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="3" className="px-4 py-16 text-center text-slate-400">
                    暂无数据，填写左侧参数后点击运行。
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-4 text-sm text-slate-500">{rawText.length} 个字符</div>
    </section>
  )
}

export default ResultTable
