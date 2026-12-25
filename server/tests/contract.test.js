import assert from "node:assert/strict"
import test from "node:test"
import { WebSocket } from "ws"
import { scoreInnings } from "../src/services/score.js"
import { pointsForPrediction } from "../src/services/scoring.js"

const BASE_URL = process.env.TEST_API_URL || "http://localhost:3000"
const WS_URL = BASE_URL.replace(/^http/i, "ws")

test("unit: scoreInnings counts legal balls only for overs", () => {
  const result = scoreInnings([
    { total: 4, legal: true, wicket: false },
    { total: 1, legal: false, wicket: false }, // wide
    { total: 0, legal: true, wicket: true },
    { total: 6, legal: true, wicket: false },
  ])
  assert.equal(result.runs, 11)
  assert.equal(result.wickets, 1)
  assert.equal(result.legalBalls, 3)
  assert.equal(result.overs, "0.3")
})

test("unit: pointsForPrediction awards 10 exact, 3 adjacent, 0 far", () => {
  assert.equal(pointsForPrediction("0-5", 4).points, 10)
  assert.equal(pointsForPrediction("0-5", 7).points, 3)
  assert.equal(pointsForPrediction("0-5", 14).points, 0)
})

test("contract: health, auth, roles, balls, chat moderation, ask, and ws replay", async () => {
  const healthRes = await fetch(`${BASE_URL}/api/health`)
  assert.equal(healthRes.status, 200)
  const health = await healthRes.json()
  assert.equal(health.status, "ok")

  const stamp = Date.now()

  // Signup fan
  const fanRes = await fetch(`${BASE_URL}/api/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Test Fan",
      email: `fan_${stamp}@example.com`,
      password: "password123",
    }),
  })
  assert.equal(fanRes.status, 201)
  const fanData = await fanRes.json()
  assert.ok(fanData.token)
  assert.equal(fanData.user.role, "fan")

  // Fan cannot call admin simulate -> 403
  const forbiddenRes = await fetch(`${BASE_URL}/api/matches/demo/simulate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${fanData.token}`,
    },
    body: JSON.stringify({ action: "step" }),
  })
  assert.equal(forbiddenRes.status, 403)

  // Signup admin
  const adminRes = await fetch(`${BASE_URL}/api/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Test Admin",
      email: `admin_${stamp}@example.com`,
      password: "password123",
      role: "admin",
    }),
  })
  assert.equal(adminRes.status, 201)
  const adminData = await adminRes.json()
  assert.equal(adminData.user.role, "admin")

  // Admin can trigger simulate -> 200
  const simRes = await fetch(`${BASE_URL}/api/matches/demo/simulate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminData.token}`,
    },
    body: JSON.stringify({ action: "step" }),
  })
  assert.equal(simRes.status, 200)

  // Balls endpoint
  const ballsRes = await fetch(`${BASE_URL}/api/matches/demo/balls?since=0`)
  assert.equal(ballsRes.status, 200)
  const ballsData = await ballsRes.json()
  assert.ok(Array.isArray(ballsData.balls))
  assert.ok(ballsData.balls.length >= 1)

  // Chat moderation blocks abuse with 422
  const abuseRes = await fetch(`${BASE_URL}/api/matches/demo/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${fanData.token}`,
    },
    body: JSON.stringify({ text: "you are an idiot" }),
  })
  assert.equal(abuseRes.status, 422)

  // Ask the match returns grounded answer
  const askRes = await fetch(`${BASE_URL}/api/matches/demo/ask`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${fanData.token}`,
    },
    body: JSON.stringify({ question: "What is the weather at the stadium?" }),
  })
  assert.equal(askRes.status, 200)
  const askData = await askRes.json()
  assert.ok(typeof askData.answer === "string" && askData.answer.length > 0)

  // WebSocket replay from since=0 delivers type="ball" with increasing seq
  const receivedSeqs = await new Promise((resolve, reject) => {
    const ws = new WebSocket(`${WS_URL}/ws?matchId=demo&since=0`)
    const seqs = []
    const timer = setTimeout(() => {
      ws.close()
      resolve(seqs)
    }, 1500)

    ws.on("message", (raw) => {
      const msg = JSON.parse(raw.toString())
      if (msg.type === "ball") {
        seqs.push(msg.seq)
      }
    })
    ws.on("error", (err) => {
      clearTimeout(timer)
      reject(err)
    })
  })

  assert.ok(receivedSeqs.length >= 1)
  for (let i = 1; i < receivedSeqs.length; i += 1) {
    assert.ok(receivedSeqs[i] > receivedSeqs[i - 1], "seq must be strictly increasing")
  }
})