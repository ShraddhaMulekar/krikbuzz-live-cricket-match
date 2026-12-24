import { useEffect, useState } from "react"
import { Link, useParams } from "react-router"
import { getBalls, getMatch } from "../api/client"
import { BallFeed } from "../components/BallFeed"
import { Scoreboard } from "../components/Scoreboard"
import { useAuth } from "../context/AuthContext"

function sameInnings(ball, match) {
  return ball.cycle === match.cycle && ball.innings === match.innings
}

export function LivePage() {
  const { matchId } = useParams()
  const { token, logout } = useAuth()
  const [match, setMatch] = useState(null)
  const [balls, setBalls] = useState([])
  const [latestSeq, setLatestSeq] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    let cancelled = false
    let timer = 0
    let seenSeq = 0
    let inningsKey = ""
    let inFlight = false

    async function refresh(isFirst) {
      if (inFlight) return
      inFlight = true
      try {
        const [matchData, ballData] = await Promise.all([
          getMatch(matchId, token),
          getBalls(matchId, isFirst ? 0 : seenSeq, token),
        ])
        if (cancelled) return

        const nextMatch = matchData.match
        const nextKey = `${nextMatch.cycle}:${nextMatch.innings}`
        const inningsChanged = nextKey !== inningsKey
        inningsKey = nextKey

        setMatch(nextMatch)
        setLatestSeq(matchData.latestSeq || 0)
        const seed = isFirst || inningsChanged ? matchData.recentBalls || [] : []
        const incoming = [...seed, ...(ballData.balls || [])]
        setBalls((current) => {
          const base = inningsChanged ? [] : current.filter((ball) => sameInnings(ball, nextMatch))
          for (const ball of incoming) {
            if (!sameInnings(ball, nextMatch)) continue
            if (!base.some((item) => item.seq === ball.seq)) base.push(ball)
          }
          base.sort((a, b) => a.seq - b.seq)
          return base
        })
        const newest = (ballData.balls || []).reduce((max, ball) => Math.max(max, ball.seq), seenSeq)
        const caughtUp = (ballData.balls || []).length < 500
        seenSeq = caughtUp ? Math.max(seenSeq, matchData.latestSeq || 0, newest) : newest
        setError("")
      } catch (err) {
        if (!cancelled) setError(err.message || "Could not load the match.")
      } finally {
        inFlight = false
        if (!cancelled) setLoading(false)
      }
    }

    setLoading(true)
    refresh(true)
    timer = window.setInterval(() => refresh(false), 2000)

    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [matchId, token])

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-lg flex-col px-4 py-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <Link to="/matches" className="text-sm font-medium text-emerald-300 underline-offset-4 hover:underline">
            All matches
          </Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">
            {match?.title || "Live match"}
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

      {error ? (
        <p role="alert" className="mt-4 rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
          {error}
        </p>
      ) : null}

      {loading && !match ? (
        <p className="mt-8 text-sm text-stone-400" role="status">
          Loading the scoreboard…
        </p>
      ) : null}

      {!loading && !match && !error ? (
        <p className="mt-8 text-sm text-stone-400">This match is not available.</p>
      ) : null}

      {match ? (
        <div className="mt-5">
          <Scoreboard match={match} />
          <p className="mt-3 text-xs text-stone-500">
            Latest stored ball seq {latestSeq}. This page asks the server again every 2 seconds. Live push is the next piece.
          </p>
          <BallFeed balls={balls.filter((ball) => sameInnings(ball, match))} />
        </div>
      ) : null}
    </main>
  )
}
