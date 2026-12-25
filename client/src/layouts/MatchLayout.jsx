import { useCallback, useEffect, useRef, useState } from "react"
import { Link, NavLink, Outlet, useParams } from "react-router"
import { getMatch } from "../api/client"
import { Scoreboard } from "../components/Scoreboard"
import { useAuth } from "../context/AuthContext"
import { useMatchSocket } from "../hooks/useMatchSocket"

function sameInnings(ball, match) {
  return ball.cycle === match.cycle && ball.innings === match.innings
}

function readCachedMatch(matchId) {
  try {
    const raw = localStorage.getItem(`krikbuzz_cache_${matchId}`)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeCachedMatch(matchId, payload) {
  try {
    localStorage.setItem(`krikbuzz_cache_${matchId}`, JSON.stringify(payload))
  } catch {
    // Ignore storage quota errors
  }
}

export function MatchLayout() {
  const { matchId } = useParams()
  const { token, user, logout } = useAuth()
  const [match, setMatch] = useState(null)
  const [balls, setBalls] = useState([])
  const [latestSeq, setLatestSeq] = useState(0)
  const [leaderboardVersion, setLeaderboardVersion] = useState(0)
  const [latestChat, setLatestChat] = useState(null)
  const [inningsSummary, setInningsSummary] = useState(null)
  const [offlineMode, setOfflineMode] = useState(false)
  const [alertsEnabled, setAlertsEnabled] = useState(
    typeof Notification !== "undefined" && Notification.permission === "granted"
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const alertsRef = useRef(alertsEnabled)
  alertsRef.current = alertsEnabled

  useEffect(() => {
    let cancelled = false

    async function loadInitial() {
      setLoading(true)
      try {
        const data = await getMatch(matchId, token)
        if (cancelled) return
        setMatch(data.match)
        setBalls(data.recentBalls || [])
        setLatestSeq(data.latestSeq || 0)
        setOfflineMode(false)
        setError("")
      } catch (err) {
        if (cancelled) return
        const cached = readCachedMatch(matchId)
        if (err.status === 0 && cached?.match) {
          setMatch(cached.match)
          setBalls(cached.balls || [])
          setLatestSeq(cached.latestSeq || 0)
          setOfflineMode(true)
          setError("")
        } else {
          setError(err.message || "Could not load the match.")
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadInitial()
    return () => {
      cancelled = true
    }
  }, [matchId, token])

  useEffect(() => {
    if (match) {
      writeCachedMatch(matchId, { match, balls: balls.slice(-30), latestSeq })
    }
  }, [matchId, match, balls, latestSeq])

  async function toggleWicketAlerts() {
    if (typeof Notification === "undefined") return
    if (alertsEnabled) {
      setAlertsEnabled(false)
      return
    }
    if (Notification.permission === "granted") {
      setAlertsEnabled(true)
      return
    }
    const perm = await Notification.requestPermission()
    setAlertsEnabled(perm === "granted")
  }

  const handleBall = useCallback((incomingBall) => {
    setOfflineMode(false)
    setLatestSeq((prev) => Math.max(prev, incomingBall.seq || 0))

    if (
      incomingBall.wicket &&
      alertsRef.current &&
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
    ) {
      new Notification("WICKET!", {
        body: incomingBall.summary,
        tag: `wicket-${incomingBall.seq}`,
      })
    }

    setMatch((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        cycle: incomingBall.cycle,
        innings: incomingBall.innings,
        score: incomingBall.score || prev.score,
      }
    })

    setBalls((prev) => {
      const same = prev.filter(
        (b) => b.cycle === incomingBall.cycle && b.innings === incomingBall.innings
      )
      if (same.some((b) => b.seq === incomingBall.seq)) return same
      const next = [...same, incomingBall]
      next.sort((a, b) => a.seq - b.seq)
      return next
    })
  }, [])

  const handleMatch = useCallback((nextMatch) => {
    setMatch((prev) => {
      if (!prev) return nextMatch
      const inningsChanged =
        prev.cycle !== nextMatch.cycle || prev.innings !== nextMatch.innings
      if (inningsChanged) {
        setBalls([])
      }
      return nextMatch
    })
  }, [])

  const handleEvent = useCallback((event) => {
    if (event?.type === "leaderboard_updated") {
      setLeaderboardVersion((v) => v + 1)
    } else if (event?.type === "chat" && event.message) {
      setLatestChat(event.message)
    } else if (event?.type === "commentary" && typeof event.seq === "number") {
      setBalls((prev) =>
        prev.map((b) => (b.seq === event.seq ? { ...b, commentary: event.commentary } : b))
      )
    } else if (event?.type === "innings_summary") {
      setInningsSummary(event)
    }
  }, [])

  const { status: socketStatus } = useMatchSocket({
    matchId,
    initialSeq: latestSeq,
    enabled: Boolean(match),
    onBall: handleBall,
    onMatch: handleMatch,
    onEvent: handleEvent,
  })

  const statusBadge =
    socketStatus === "live"
      ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-300"
      : "border-amber-400/40 bg-amber-500/10 text-amber-200"

  const tabs = [
    { to: `/matches/${matchId}`, label: "Live", end: true },
    { to: `/matches/${matchId}/predict`, label: "Predict" },
    { to: `/matches/${matchId}/leaderboard`, label: "Leaderboard" },
    { to: `/matches/${matchId}/chat`, label: "Chat" },
    { to: `/matches/${matchId}/ask`, label: "Ask" },
    ...(user?.role === "admin" ? [{ to: `/matches/${matchId}/admin`, label: "Admin" }] : []),
  ]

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
        <div className="flex flex-wrap items-center justify-end gap-2">
          {typeof Notification !== "undefined" ? (
            <button
              type="button"
              onClick={toggleWicketAlerts}
              className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                alertsEnabled
                  ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-300"
                  : "border-white/15 text-stone-300 hover:bg-white/5"
              }`}
            >
              {alertsEnabled ? "Wicket alerts: On" : "Wicket alerts: Off"}
            </button>
          ) : null}
          <span className={`rounded-full border px-2.5 py-1 text-xs font-medium capitalize ${statusBadge}`}>
            {socketStatus}
          </span>
          <button
            type="button"
            onClick={logout}
            className="rounded-xl border border-white/15 px-3 py-2 text-sm font-medium text-stone-200 hover:bg-white/5"
          >
            Log out
          </button>
        </div>
      </header>

      {offlineMode ? (
        <p role="status" className="mt-4 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          Offline mode — showing last cached scorecard and balls.
        </p>
      ) : null}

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

          <nav aria-label="Match sections" className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
            {tabs.map((tab) => (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  `shrink-0 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                    isActive
                      ? "bg-emerald-500 text-stone-950"
                      : "border border-white/10 bg-white/5 text-stone-300 hover:bg-white/10"
                  }`
                }
              >
                {tab.label}
              </NavLink>
            ))}
          </nav>

          <Outlet
            context={{
              match,
              balls: balls.filter((b) => sameInnings(b, match)),
              latestSeq,
              socketStatus,
              leaderboardVersion,
              latestChat,
              inningsSummary,
            }}
          />
        </div>
      ) : null}
    </main>
  )
}