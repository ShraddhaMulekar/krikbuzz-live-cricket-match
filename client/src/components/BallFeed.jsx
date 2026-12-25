function deliveryLabel(ball) {
  const overText = `${Math.max(ball.over - 1, 0)}.${ball.ball}`
  if (ball.extra === "wide") return `${overText} wd`
  if (ball.extra === "no-ball") return `${overText} nb`
  return overText
}

function resultLabel(ball) {
  if (ball.wicket) return "W"
  if (ball.extra === "wide") return "wd"
  if (ball.extra === "no-ball") return "nb"
  return String(ball.total)
}

export function BallFeed({ balls }) {
  const newest = balls[balls.length - 1]

  return (
    <section className="mt-4" aria-labelledby="feed-title">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="feed-title" className="text-lg font-medium text-white">
          Ball by ball
        </h2>
        <p className="text-xs text-stone-500">Newest last</p>
      </div>
      <p className="sr-only" aria-live="polite">
        {newest ? `New ball. ${newest.summary}` : "Waiting for the first ball."}
      </p>

      {balls.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-white/15 px-4 py-8 text-sm text-stone-400">
          No balls in this innings yet. The demo sends one about every 3 seconds.
        </p>
      ) : (
        <ol className="mt-3 flex flex-col gap-2">
          {balls.map((ball) => (
            <li key={ball.seq} className="rounded-2xl border border-white/10 bg-stone-900/80 px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold text-emerald-200">{deliveryLabel(ball)}</p>
                <p
                  className={`min-w-8 text-right text-sm font-semibold ${ball.wicket ? "text-rose-300" : "text-white"}`}
                >
                  {resultLabel(ball)}
                </p>
              </div>
              <p className="mt-1 text-sm leading-6 text-stone-200">{ball.summary}</p>
              {ball.commentary ? (
                <p className="mt-1.5 rounded-lg border border-emerald-400/20 bg-emerald-500/5 px-2.5 py-1.5 text-xs text-emerald-200">
                  AI: {ball.commentary}
                </p>
              ) : null}
              <p className="mt-1 text-xs text-stone-500">
                {ball.batter} · {ball.bowler} · seq {ball.seq}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}