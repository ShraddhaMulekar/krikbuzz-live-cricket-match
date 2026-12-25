import { BallModel } from "../models/ballModel.js"
import { MatchModel } from "../models/matchModel.js"
import { generateBallCommentary, generateInningsSummary } from "./ai.js"
import { scoreInnings } from "./score.js"
import { scoreCompletedOver } from "./scoring.js"
import { broadcastToMatch } from "../ws/hub.js"

const DEMO_ID = "demo"
const TEAMS = {
  "Demo XI": ["A. Rao", "V. Iyer", "S. Nair", "K. Das", "M. Sen", "P. Roy", "H. Lal", "R. Bose", "J. Dev", "T. Paul", "N. Shah"],
  "Rival XI": ["L. Cole", "B. Hart", "D. Owen", "C. Blake", "F. Reed", "M. Shaw", "G. Pike", "S. Lane", "H. Brooks", "W. Dean", "P. Knox"],
}

function swap(state) {
  const striker = state.strikerIndex
  state.strikerIndex = state.nonStrikerIndex
  state.nonStrikerIndex = striker
}

function freshState(match) {
  return {
    strikerIndex: 0,
    nonStrikerIndex: 1,
    nextBatterIndex: 2,
    bowlerIndex: 0,
    legalBalls: 0,
    runs: 0,
    wickets: 0,
    batting: match.batting,
    bowling: match.bowling,
  }
}

function applyStored(state, ball) {
  state.runs += ball.total
  if (ball.wicket) {
    state.strikerIndex = state.nextBatterIndex
    state.nextBatterIndex += 1
    state.wickets += 1
  } else if (ball.total % 2 === 1) {
    swap(state)
  }

  if (ball.legal) {
    state.legalBalls += 1
    if (state.legalBalls % 6 === 0) {
      swap(state)
      const bowlers = TEAMS[state.bowling]
      state.bowlerIndex = (state.bowlerIndex + 1) % bowlers.length
    }
  }
}

function rollOutcome() {
  const roll = Math.random()
  if (roll < 0.06) return { kind: "wicket", runs: 0 }
  if (roll < 0.1) return { kind: "wide", runs: 1 }
  if (roll < 0.13) return { kind: "noball", runs: 1 }
  if (roll < 0.4) return { kind: "run", runs: 0 }
  if (roll < 0.62) return { kind: "run", runs: 1 }
  if (roll < 0.78) return { kind: "run", runs: 2 }
  if (roll < 0.84) return { kind: "run", runs: 3 }
  if (roll < 0.94) return { kind: "run", runs: 4 }
  return { kind: "run", runs: 6 }
}

function describe(outcome, batter, bowler) {
  if (outcome.kind === "wicket") return `WICKET. ${batter} is out, bowled by ${bowler}.`
  if (outcome.kind === "wide") return `WIDE. ${bowler} strays off line. 1 extra.`
  if (outcome.kind === "noball") return `NO BALL. ${bowler} oversteps. 1 extra.`
  if (outcome.runs === 0) return `Dot ball. ${batter} defends ${bowler}.`
  if (outcome.runs === 4) return `FOUR. ${batter} finds the boundary off ${bowler}.`
  if (outcome.runs === 6) return `SIX. ${batter} clears the rope off ${bowler}.`
  const label = outcome.runs === 1 ? "run" : "runs"
  return `${outcome.runs} ${label}. ${batter} works it off ${bowler}.`
}

function buildBall(match, state, seq, outcome) {
  const batters = TEAMS[state.batting]
  const bowlers = TEAMS[state.bowling]
  const batter = batters[Math.min(state.strikerIndex, batters.length - 1)]
  const bowler = bowlers[state.bowlerIndex]
  const legal = outcome.kind === "run" || outcome.kind === "wicket"
  const over = Math.floor(state.legalBalls / 6) + 1
  const ball = legal ? (state.legalBalls % 6) + 1 : state.legalBalls % 6

  return {
    matchId: match._id,
    seq,
    cycle: match.cycle,
    innings: match.innings,
    over,
    ball,
    runs: outcome.kind === "run" || outcome.kind === "wicket" ? outcome.runs : 0,
    extra: outcome.kind === "wide" ? "wide" : outcome.kind === "noball" ? "no-ball" : null,
    extraRuns: legal ? 0 : outcome.runs,
    total: outcome.runs,
    legal,
    wicket: outcome.kind === "wicket",
    batter,
    bowler,
    summary: describe(outcome, batter, bowler),
  }
}

function inningsDone(match, state) {
  if (state.wickets >= 10) return true
  if (state.legalBalls >= match.overs * 6) return true
  if (match.innings === 2 && match.target != null && state.runs >= match.target) return true
  return false
}

async function ensureDemoMatch() {
  await MatchModel.updateOne(
    { _id: DEMO_ID },
    {
      $setOnInsert: {
        _id: DEMO_ID,
        title: "Demo XI vs Rival XI",
        teams: ["Demo XI", "Rival XI"],
        batting: "Demo XI",
        bowling: "Rival XI",
        status: "live",
        format: "T20",
        overs: 20,
        innings: 1,
        cycle: 1,
        target: null,
      },
    },
    { upsert: true }
  )
  return MatchModel.findById(DEMO_ID)
}

async function loadState(match) {
  const balls = await BallModel.find({
    matchId: match._id,
    cycle: match.cycle,
    innings: match.innings,
  }).sort({ seq: 1 })

  const state = freshState(match)
  for (const ball of balls) applyStored(state, ball)

  const last = await BallModel.findOne({ matchId: match._id }).sort({ seq: -1 })
  return { state, balls, nextSeq: last ? last.seq + 1 : 1 }
}

async function advanceInnings(match, state) {
  if (match.innings === 1) {
    match.innings = 2
    match.target = state.runs + 1
    match.batting = state.bowling
    match.bowling = state.batting
  } else {
    match.cycle += 1
    match.innings = 1
    match.target = null
    match.batting = match.teams[0]
    match.bowling = match.teams[1]
  }
  match.status = "live"
  await match.save()
}

function publicMatch(match, score) {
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
    score,
  }
}

let ticking = false

export async function deliverBall(matchId = DEMO_ID) {
  if (ticking) return null
  ticking = true
  try {
    const match = await MatchModel.findById(matchId)
    if (!match) return null

    const { state, balls, nextSeq } = await loadState(match)
    const outcome = rollOutcome()
    const stored = buildBall(match, state, nextSeq, outcome)
    const created = await BallModel.create(stored)
    applyStored(state, stored)

    const inningsBalls = [...balls, created]
    const currentScore = scoreInnings(inningsBalls)

    broadcastToMatch(match._id, {
      type: "ball",
      seq: created.seq,
      matchId: created.matchId,
      cycle: created.cycle,
      innings: created.innings,
      over: created.over,
      ball: created.ball,
      runs: created.runs,
      extra: created.extra,
      extraRuns: created.extraRuns,
      total: created.total,
      legal: created.legal,
      wicket: created.wicket,
      batter: created.batter,
      bowler: created.bowler,
      summary: created.summary,
      commentary: null,
      score: currentScore,
    })

    generateBallCommentary(created)
      .then(async (commentary) => {
        await BallModel.updateOne({ _id: created._id }, { $set: { commentary } })
        broadcastToMatch(match._id, {
          type: "commentary",
          seq: created.seq,
          matchId: created.matchId,
          commentary,
        })
      })
      .catch(() => {})

    const overFinished = created.legal && state.legalBalls % 6 === 0
    const isInningsDone = inningsDone(match, state)

    if (overFinished || isInningsDone) {
      const scored = await scoreCompletedOver({
        matchId: match._id,
        cycle: created.cycle,
        innings: created.innings,
        over: created.over,
      })
      if (scored.updatedCount > 0) {
        broadcastToMatch(match._id, {
          type: "leaderboard_updated",
          over: created.over,
        })
      }
    }

    if (isInningsDone) {
      const completedInnings = match.innings
      const completedTeam = match.batting

      generateInningsSummary(match, inningsBalls, currentScore)
        .then((highlights) => {
          broadcastToMatch(match._id, {
            type: "innings_summary",
            innings: completedInnings,
            team: completedTeam,
            score: currentScore,
            highlights,
          })
        })
        .catch(() => {})

      await advanceInnings(match, state)
      broadcastToMatch(match._id, {
        type: "match",
        match: publicMatch(match, scoreInnings([])),
      })
    }

    return created
  } catch (error) {
    if (error?.code !== 11000) {
      console.log("Simulator ball failed:", error.message)
    }
    return null
  } finally {
    ticking = false
  }
}

export function isSimulatorRunning() {
  return Boolean(globalThis.__krikbuzzSimulator)
}

export function pauseSimulator() {
  if (globalThis.__krikbuzzSimulator) {
    clearInterval(globalThis.__krikbuzzSimulator)
    globalThis.__krikbuzzSimulator = null
  }
  return false
}

export function resumeSimulator() {
  if (!globalThis.__krikbuzzSimulator) {
    globalThis.__krikbuzzSimulator = setInterval(() => deliverBall(DEMO_ID), 3000)
  }
  return true
}

export function startSimulator() {
  pauseSimulator()

  ensureDemoMatch()
    .then(() => {
      deliverBall(DEMO_ID)
      resumeSimulator()
      console.log("Demo match simulator started for match id demo")
    })
    .catch((error) => {
      console.log("Simulator did not start:", error.message)
    })
}