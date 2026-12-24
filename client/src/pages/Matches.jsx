import { useEffect, useState } from "react"
import { getMatches } from "../api/client"
import { MatchCard } from "../components/MatchCard"
import { useAuth } from "../context/AuthContext"

export function MatchesPage() {
  const { user, token, logout } = useAuth()
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const data = await getMatches(token)
        if (!cancelled) {
          setMatches(data.matches || [])
          setError("")
        }
      } catch (err) {
        if (!cancelled) setError(err.message || "Could not load matches.")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [token])

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-lg flex-col px-4 py-8">
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold tracking-[0.2em] text-emerald-300 uppercase">
            Krikbuzz Live
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">Matches</h1>
          <p className="mt-1 text-sm text-stone-400">
            {user?.name ? `${user.name} · ${user.role}` : "Signed in"}
          </p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="rounded-xl border border-white/15 px-3 py-2 text-sm font-medium text-stone-200 hover:bg-white/5"
        >
          Log out
        </button>
      </header>

      {error ? (
        <p role="alert" className="mt-6 rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="mt-8 text-sm text-stone-400" role="status">
          Loading matches…
        </p>
      ) : null}

      {!loading && !error && matches.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-white/15 px-5 py-8 text-sm text-stone-400">
          No matches yet. Start the server so the demo match can be created.
        </p>
      ) : null}

      <div className="mt-6 flex flex-col gap-4">
        {matches.map((match) => (
          <MatchCard key={match.id} match={match} />
        ))}
      </div>
    </main>
  )
}
