import { useOutletContext } from "react-router"
import { BallFeed } from "../components/BallFeed"

export function LivePage() {
  const {
    balls = [],
    latestSeq = 0,
    socketStatus = "connecting",
    inningsSummary = null,
  } = useOutletContext() || {}

  return (
    <div className="mt-3">
      <p className="text-xs text-stone-500">
        Latest ball seq {latestSeq} · WebSocket {socketStatus}
      </p>

      {inningsSummary ? (
        <section
          aria-label="Innings summary"
          className="mt-3 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
            Innings {inningsSummary.innings} Summary · {inningsSummary.team} (
            {inningsSummary.score?.runs}/{inningsSummary.score?.wickets})
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-stone-100">
            {(inningsSummary.highlights || []).map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <BallFeed balls={balls} />
    </div>
  )
}