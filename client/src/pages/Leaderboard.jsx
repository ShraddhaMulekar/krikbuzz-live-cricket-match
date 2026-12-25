import { useEffect, useState } from "react"
import { useOutletContext } from "react-router"
import { getLeaderboard } from "../api/client"
import { LeaderboardTable } from "../components/LeaderboardTable"
import { useAuth } from "../context/AuthContext"

export function LeaderboardPage() {
  const { match, leaderboardVersion } = useOutletContext()
  const { token } = useAuth()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const data = await getLeaderboard(match.id, token)
        if (!cancelled) {
          setRows(data.leaderboard || [])
          setError("")
        }
      } catch (err) {
        if (!cancelled) setError(err.message || "Could not load leaderboard.")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [match.id, token, leaderboardVersion])

  return (
    <section className="mt-4" aria-labelledby="leaderboard-title">
      <div className="flex items-baseline justify-between">
        <h2 id="leaderboard-title" className="text-lg font-medium text-white">
          Leaderboard
        </h2>
        <span className="text-xs text-stone-400">Updates after each over</span>
      </div>

      {error ? (
        <p role="alert" className="mt-3 rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="mt-4 text-sm text-stone-400" role="status">
          Loading leaderboard…
        </p>
      ) : (
        <LeaderboardTable rows={rows} />
      )}
    </section>
  )
}