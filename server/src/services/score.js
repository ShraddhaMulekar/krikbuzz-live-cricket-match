export function scoreInnings(balls) {
  let runs = 0
  let wickets = 0
  let legalBalls = 0

  for (const ball of balls) {
    runs += ball.total || 0
    if (ball.wicket) wickets += 1
    if (ball.legal) legalBalls += 1
  }

  const completedOvers = Math.floor(legalBalls / 6)
  const ballsThisOver = legalBalls % 6
  const oversBowled = legalBalls / 6
  const runRate = oversBowled === 0 ? 0 : runs / oversBowled

  return {
    runs,
    wickets,
    legalBalls,
    overs: `${completedOvers}.${ballsThisOver}`,
    runRate: Number(runRate.toFixed(2)),
  }
}
