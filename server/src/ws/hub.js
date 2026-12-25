import { createClient } from "redis"
import { WebSocket, WebSocketServer } from "ws"
import { BallModel } from "../models/ballModel.js"
import { MatchModel } from "../models/matchModel.js"
import { scoreInnings } from "../services/score.js"

const REDIS_CHANNEL = "krikbuzz:events"
const rooms = new Map()
let pubClient = null
let subClient = null

function addToRoom(matchId, ws) {
  if (!rooms.has(matchId)) {
    rooms.set(matchId, new Set())
  }
  rooms.get(matchId).add(ws)
}

function removeFromRoom(matchId, ws) {
  const set = rooms.get(matchId)
  if (!set) return
  set.delete(ws)
  if (set.size === 0) rooms.delete(matchId)
}

function formatBall(ball) {
  return {
    type: "ball",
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

function sendJson(ws, payload) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload))
  }
}

function deliverLocally(matchId, payload) {
  const clients = rooms.get(matchId)
  if (!clients || clients.size === 0) return

  for (const ws of clients) {
    if (ws.readyState !== WebSocket.OPEN) continue

    if (ws.isReplaying) {
      ws.pendingQueue.push(payload)
      continue
    }

    if (payload.type === "ball") {
      if (payload.seq <= ws.lastSentSeq) continue
      ws.lastSentSeq = payload.seq
    }

    sendJson(ws, payload)
  }
}

async function setupRedisPubSub() {
  const redisUrl = process.env.REDIS_URL
  if (!redisUrl) return

  try {
    pubClient = createClient({ url: redisUrl })
    subClient = pubClient.duplicate()

    pubClient.on("error", (err) => console.log("Redis pub error:", err.message))
    subClient.on("error", (err) => console.log("Redis sub error:", err.message))

    await Promise.all([pubClient.connect(), subClient.connect()])

    await subClient.subscribe(REDIS_CHANNEL, (raw) => {
      try {
        const { matchId, payload } = JSON.parse(raw)
        if (matchId && payload) {
          deliverLocally(matchId, payload)
        }
      } catch {
        // Ignore malformed pub/sub message
      }
    })

    console.log("WebSocket hub connected to Redis pub/sub")
  } catch (err) {
    console.log("Redis unavailable, using local WS broadcast:", err.message)
    pubClient = null
    subClient = null
  }
}

export function initWebSocketHub(server) {
  const wss = new WebSocketServer({ server, path: "/ws" })
  setupRedisPubSub()

  wss.on("connection", async (ws, req) => {
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`)
    const matchId = url.searchParams.get("matchId") || "demo"
    const rawSince = url.searchParams.get("since")
    const since = rawSince !== null && rawSince !== "" ? Number(rawSince) : 0

    if (!Number.isInteger(since) || since < 0) {
      sendJson(ws, { type: "error", message: "since must be a whole number." })
      ws.close(1008, "Invalid since")
      return
    }

    ws.isReplaying = true
    ws.pendingQueue = []
    ws.lastSentSeq = since
    ws.matchId = matchId

    addToRoom(matchId, ws)

    ws.on("close", () => {
      removeFromRoom(matchId, ws)
    })

    ws.on("error", () => {
      removeFromRoom(matchId, ws)
    })

    try {
      const match = await MatchModel.findById(matchId)
      if (!match) {
        sendJson(ws, { type: "error", message: "Match not found." })
        ws.close(1008, "Match not found")
        return
      }

      const missedBalls = await BallModel.find({
        matchId,
        seq: { $gt: since },
      }).sort({ seq: 1 })

      for (const ball of missedBalls) {
        if (ws.readyState !== WebSocket.OPEN) break
        sendJson(ws, formatBall(ball))
        ws.lastSentSeq = Math.max(ws.lastSentSeq, ball.seq)
      }

      const currentBalls = await BallModel.find({
        matchId: match._id,
        cycle: match.cycle,
        innings: match.innings,
      }).sort({ seq: 1 })

      sendJson(ws, {
        type: "match",
        match: {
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
          score: scoreInnings(currentBalls),
        },
      })

      ws.isReplaying = false
      for (const queued of ws.pendingQueue) {
        if (queued.type === "ball" && queued.seq <= ws.lastSentSeq) continue
        sendJson(ws, queued)
        if (queued.type === "ball") {
          ws.lastSentSeq = Math.max(ws.lastSentSeq, queued.seq)
        }
      }
      ws.pendingQueue = []
    } catch {
      ws.close(1011, "Replay failed")
    }
  })

  return wss
}

export function broadcastToMatch(matchId, payload) {
  if (pubClient?.isReady) {
    pubClient
      .publish(REDIS_CHANNEL, JSON.stringify({ matchId, payload }))
      .catch(() => deliverLocally(matchId, payload))
    return
  }

  deliverLocally(matchId, payload)
}