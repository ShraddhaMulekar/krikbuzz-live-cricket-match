import { BallModel } from "../../models/ballModel.js"
import { MatchModel } from "../../models/matchModel.js"
import { scoreInnings } from "../../services/score.js"
import {
  deliverBall,
  isSimulatorRunning,
  pauseSimulator,
  resumeSimulator,
} from "../../services/simulator.js"

function publicMatch(match) {
  return {
    id: match._id,
    title: match.title,
    teams: match.teams,
    batting: match.batting,
    bowling: match.bowling,
    status: match.status,
    format: match.format,
    overs: match.overs,
    innings: match.innings,
    cycle: match.cycle,
    target: match.target,
  }
}

function publicBall(ball) {
  return {
    seq: ball.seq,
    matchId: ball.matchId,
    cycle: ball.cycle,
    innings: ball.innings,
    over: ball.over,
    ball: ball.ball,
    runs: ball.runs,
    extra: ball.extra,
    extraRuns: ball.extraRuns,
    total: ball.total,
    legal: ball.legal,
    wicket: ball.wicket,
    batter: ball.batter,
    bowler: ball.bowler,
    summary: ball.summary,
    commentary: ball.commentary || null,
  }
}

async function scoreFor(match) {
  const balls = await BallModel.find({
    matchId: match._id,
    cycle: match.cycle,
    innings: match.innings,
  }).sort({ seq: 1 })
  return scoreInnings(balls)
}

export async function listMatches(_req, res) {
  try {
    const matches = await MatchModel.find().sort({ updatedAt: -1 })
    const payload = await Promise.all(
      matches.map(async (match) => ({
        ...publicMatch(match),
        score: await scoreFor(match),
      }))
    )
    return res.json({ status: true, matches: payload })
  } catch {
    return res.status(500).json({ status: false, message: "Could not load matches." })
  }
}

export async function getMatch(req, res) {
  try {
    const match = await MatchModel.findById(req.params.id)
    if (!match) {
      return res.status(404).json({ status: false, message: "Match not found." })
    }

    const [score, recent, latest] = await Promise.all([
      scoreFor(match),
      BallModel.find({
        matchId: match._id,
        cycle: match.cycle,
        innings: match.innings,
      })
        .sort({ seq: -1 })
        .limit(18),
      BallModel.findOne({ matchId: match._id }).sort({ seq: -1 }),
    ])

    return res.json({
      status: true,
      match: { ...publicMatch(match), score },
      recentBalls: recent.reverse().map(publicBall),
      latestSeq: latest ? latest.seq : 0,
    })
  } catch {
    return res.status(500).json({ status: false, message: "Could not load this match." })
  }
}

export async function listBalls(req, res) {
  const raw = req.query.since
  const since = raw === undefined || raw === "" ? 0 : Number(raw)
  if (!Number.isInteger(since) || since < 0) {
    return res.status(400).json({
      status: false,
      message: "since must be a whole number.",
    })
  }

  try {
    const match = await MatchModel.findById(req.params.id)
    if (!match) {
      return res.status(404).json({ status: false, message: "Match not found." })
    }

    const balls = await BallModel.find({
      matchId: match._id,
      seq: { $gt: since },
    })
      .sort({ seq: 1 })
      .limit(500)

    return res.json({ balls: balls.map(publicBall) })
  } catch {
    return res.status(500).json({ status: false, message: "Could not load balls." })
  }
}

export async function simulateMatch(req, res) {
  const action = req.body?.action || "step"
  if (!["step", "pause", "resume", "status"].includes(action)) {
    return res.status(400).json({
      status: false,
      message: "action must be step, pause, resume, or status.",
    })
  }

  try {
    const match = await MatchModel.findById(req.params.id)
    if (!match) {
      return res.status(404).json({ status: false, message: "Match not found." })
    }

    if (action === "pause") {
      pauseSimulator()
    } else if (action === "resume") {
      resumeSimulator()
    } else if (action === "step") {
      await deliverBall(match._id)
    }

    return res.json({
      status: true,
      action,
      running: isSimulatorRunning(),
    })
  } catch {
    return res.status(500).json({ status: false, message: "Simulator action failed." })
  }
}