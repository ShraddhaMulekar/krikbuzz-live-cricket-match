import { useAuth } from "../context/AuthContext"

export function MatchesPage() {
  const { user, logout } = useAuth()

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-lg flex-col px-4 py-8">
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold tracking-[0.2em] text-emerald-300 uppercase">
            Krikbuzz Live
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
            You are in
          </h1>
        </div>
        <button
          type="button"
          onClick={logout}
          className="rounded-xl border border-white/15 px-3 py-2 text-sm font-medium text-stone-200 hover:bg-white/5"
        >
          Log out
        </button>
      </header>

      <section className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-5 text-left" aria-live="polite">
        <h2 className="text-lg font-medium text-white">Account</h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div>
            <dt className="text-stone-400">Name</dt>
            <dd className="text-base text-white">{user?.name || "—"}</dd>
          </div>
          <div>
            <dt className="text-stone-400">Email</dt>
            <dd className="text-base text-white">{user?.email || "—"}</dd>
          </div>
          <div>
            <dt className="text-stone-400">Role</dt>
            <dd className="text-base capitalize text-white">{user?.role || "—"}</dd>
          </div>
        </dl>
      </section>

      <section className="mt-4 rounded-2xl border border-dashed border-white/15 px-5 py-8 text-left">
        <h2 className="text-lg font-medium text-white">Matches</h2>
        <p className="mt-2 text-sm leading-6 text-stone-400">
          No live matches on this screen yet. Auth is the piece to check now. The scoreboard comes next.
        </p>
      </section>
    </main>
  )
}
