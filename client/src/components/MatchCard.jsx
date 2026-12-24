import { Link } from "react-router"

export function MatchCard({ match }) {
  const score = match.score
  const scoreLine = score ? `${score.runs}/${score.wickets}` : "—"

  return (
    <article className="rounded-2xl border border-white/10 bg-white/5 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold tracking-[0.16em] text-emerald-300 uppercase">
          {match.status === "live" ? "Live" : match.status}
        </p>
        <p className="text-xs text-stone-400">{match.format}</p>
      </div>
      <h2 className="mt-2 text-lg font-semibold text-white">{match.title}</h2>
      <p className="mt-1 text-sm text-stone-400">
        {match.batting} batting · innings {match.innings}
      </p>
      <p className="mt-4 text-3xl font-semibold tracking-tight text-white">{scoreLine}</p>
      <p className="mt-1 text-sm text-stone-400">
        {score ? `${score.overs} overs · RR ${score.runRate.toFixed(2)}` : "Score not in yet"}
      </p>
      <Link
        to={`/matches/${match.id}`}
        className="mt-4 inline-flex rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-stone-950 hover:bg-emerald-300"
      >
        Open scoreboard
      </Link>
    </article>
  )
}
