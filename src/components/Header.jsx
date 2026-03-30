import { useContext } from 'react'
import { AuthCtx } from '../App'

export default function Header({ title, description, extra }) {
  const { user } = useContext(AuthCtx)

  return (
    <header className="mb-6 flex flex-col gap-4 rounded-3xl border border-slate-800 bg-slate-900/80 p-6 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <div className="text-xs uppercase tracking-[0.25em] text-cyan-400">{user?.role_name}</div>
        <h2 className="mt-2 text-2xl font-bold text-white">{title}</h2>
        {description ? <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">{description}</p> : null}
      </div>
      {extra ? <div>{extra}</div> : null}
    </header>
  )
}
