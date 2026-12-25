import { useCallback, useEffect, useState } from "react"
import { useOutletContext } from "react-router"
import { createPrediction, getMyPredictions } from "../api/client"
import { PredictionForm } from "../components/PredictionForm"
import { useAuth } from "../context/AuthContext"

export function PredictPage() {
  const { match, leaderboardVersion } = useOutletContext()
  const { token } = useAuth()
  const [predictions, setPredictions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const legalBalls = match?.score?.legalBalls || 0
  const nextOver = Math.floor(legalBalls / 6) + 2

  const loadMine = useCallback(async () => {
    try {
      const data = await getMyPredictions(match.id, token)
      setPredictions(data.predictions || [])
      setError("")
    } catch (err) {
      setError(err.message || "Could not load your predictions.")
    } finally {
      setLoading(false)
    }
  }, [match.id, token])

  useEffect(() => {
    loadMine()
  }, [loadMine, leaderboardVersion, match.innings, match.cycle])

  async function handleCreate(payload) {
    await createPrediction(match.id, payload, token)
    await loadMine()
  }

  const alreadyPredicted = predictions.some(
    (p) => p.innings === match.innings && p.over === nextOver
  )

  return (
    <section className="mt-4 flex flex-col gap-4">
      <PredictionForm
        nextOver={nextOver}
        innings={match.innings}
        maxOvers={match.overs}
        alreadyPredicted={alreadyPredicted}
        onSubmit={handleCreate}
      />

      <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <h3 className="text-base font-medium text-white">Your predictions</h3>

        {error ? (
          <p role="alert" className="mt-3 text-sm text-rose-300">
            {error}
          </p>
        ) : null}

        {loading ? (
          <p className="mt-3 text-sm text-stone-400" role="status">
            Loading predictions…
          </p>
        ) : predictions.length === 0 ? (
          <p className="mt-3 text-sm text-stone-400">
            No predictions yet for this match. Pick a bucket for Over {nextOver} above!
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {predictions.map((p) => (
              <li
                key={p._id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-stone-900/70 px-3.5 py-2.5 text-sm"
              >
                <div>
                  <p className="font-medium text-white">
                    Innings {p.innings} · Over {p.over}
                  </p>
                  <p className="text-xs text-stone-400">
                    Predicted: <span className="text-stone-200">{p.bucket}</span>
                    {p.actualRuns !== null ? ` · Actual: ${p.actualRuns} (${p.actualBucket})` : ""}
                  </p>
                </div>
                <span
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    p.points === null
                      ? "bg-white/10 text-stone-300"
                      : p.points === 10
                        ? "bg-emerald-500/20 text-emerald-300"
                        : p.points === 3
                          ? "bg-amber-500/20 text-amber-200"
                          : "bg-stone-800 text-stone-400"
                  }`}
                >
                  {p.points === null ? "Pending" : `+${p.points} pts`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}   