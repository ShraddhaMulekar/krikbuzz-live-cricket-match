export function Scoreboard({ match }) {
  const score = match.score || { runs: 0, wickets: 0, overs: "0.0", runRate: 0 }
  const targetText =
    match.target == null ? "No target yet" : `Target ${match.target}`

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5" aria-labelledby="scoreboard-title">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold tracking-[0.16em] text-emerald-300 uppercase">
          {match.status === "live" ? "Live" : match.status} · innings {match.innings}
        </p>
        <p className="text-xs text-stone-400">{match.format}</p>
      </div>
      <h2 id="scoreboard-title" className="mt-2 text-sm text-stone-300">
        {match.batting}
        <span className="text-stone-500"> vs </span>
        {match.bowling}
      </h2>
      <p className="mt-3 text-5xl font-semibold tracking-tight text-white" aria-live="polite">
        {score.runs}/{score.wickets}
      </p>
      <dl className="mt-4 grid grid-cols-3 gap-3 text-left">
        <div>
          <dt className="text-xs text-stone-400">Overs</dt>
          <dd className="text-lg font-medium text-white">{score.overs}</dd>
        </div>
        <div>
          <dt className="text-xs text-stone-400">Run rate</dt>
          <dd className="text-lg font-medium text-white">{Number(score.runRate).toFixed(2)}</dd>
        </div>
        <div>
          <dt className="text-xs text-stone-400">Target</dt>
          <dd className="text-lg font-medium text-white">{match.target ?? "—"}</dd>
        </div>
      </dl>
      <p className="mt-3 text-sm text-stone-400">{targetText}. Overs count legal balls only.</p>
    </section>
  )
}
