import { scoreInnings } from "./score.js"

const BLOCKED_TERMS = [
  "fuck",
  "shit",
  "bitch",
  "asshole",
  "bastard",
  "cunt",
  "slut",
  "whore",
  "idiot",
  "moron",
  "stupid",
  "kill yourself",
  "kys",
  "die",
  "hate you",
  "loser",
]

let groqCooldownUntil = 0

function containsBlockedTerm(text) {
  const lower = text.toLowerCase()
  return BLOCKED_TERMS.some((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    return new RegExp(`\\b${escaped}\\b`, "i").test(lower)
  })
}

async function callLlm(systemPrompt, userPrompt, { json = false, bypassCooldown = false } = {}) {
  const geminiKey = process.env.GEMINI_API_KEY
  const groqKey = process.env.GROQ_API_KEY

  if (geminiKey) {
    try {
      const model = process.env.GEMINI_MODEL || "gemini-helium"
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
          generationConfig: {
            temperature: 0.2,
            ...(json ? { responseMimeType: "application/json" } : {}),
          },
        }),
      })
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`)
      const data = await res.json()
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || ""
      return json ? JSON.parse(raw || "{}") : raw.trim()
    } catch (err) {
      if (!groqKey) throw err
      console.log("Gemini failed, trying Groq:", err.message)
    }
  }

  if (groqKey && (bypassCooldown || Date.now() >= groqCooldownUntil)) {
    const model = process.env.GROQ_MODEL || "openai/gpt-oss-20b"
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${groqKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        ...(json ? { response_format: { type: "json_object" } } : {}),
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    })
    if (res.status === 429) {
      groqCooldownUntil = Date.now() + 30_000
      throw new Error("Groq HTTP 429 (cooldown 30s)")
    }
    if (!res.ok) throw new Error(`Groq HTTP ${res.status}`)
    const data = await res.json()
    const raw = data?.choices?.[0]?.message?.content || ""
    return json ? JSON.parse(raw || "{}") : raw.trim()
  }

  return null
}

export async function moderateMessage(text) {
  if (containsBlockedTerm(text)) {
    return {
      allowed: false,
      reason: "Your message was blocked for abusive or offensive language.",
    }
  }

  try {
    const systemPrompt =
      'You are a strict chat moderator for a live cricket fan chat. Allow normal cricket banter, excitement, and criticism of play. Block profanity, slurs, personal attacks, threats, harassment, or spam. Respond ONLY with JSON: {"allowed": true} or {"allowed": false, "reason": "short reason"}.'
    const result = await callLlm(systemPrompt, `Message: ${JSON.stringify(text)}`, { json: true })

    if (result && typeof result.allowed === "boolean") {
      return {
        allowed: result.allowed,
        reason: result.reason || "Your message was blocked by moderation.",
      }
    }
  } catch (err) {
    console.log("AI moderation fallback:", err.message)
  }

  return { allowed: true }
}

function fallbackCommentary(ball) {
  const overLabel = `${Math.max(ball.over - 1, 0)}.${ball.ball}`
  if (ball.wicket) return `${overLabel}: Big breakthrough! ${ball.bowler} removes ${ball.batter}!`
  if (ball.extra === "wide") return `${overLabel}: ${ball.bowler} drifts wide, conceding 1 extra.`
  if (ball.extra === "no-ball") return `${overLabel}: Overstepped! ${ball.bowler} bowls a no-ball.`
  if (ball.runs === 6) return `${overLabel}: Massive strike! ${ball.batter} launches ${ball.bowler} for six!`
  if (ball.runs === 4) return `${overLabel}: Cracked away for four by ${ball.batter} off ${ball.bowler}.`
  if (ball.runs === 0) return `${overLabel}: Tight line from ${ball.bowler}, ${ball.batter} plays out a dot.`
  return `${overLabel}: ${ball.batter} rotates strike with ${ball.runs} off ${ball.bowler}.`
}

export async function generateBallCommentary(ball) {
  const isHighlightBall = ball.wicket || ball.runs === 4 || ball.runs === 6
  if (!isHighlightBall) {
    return fallbackCommentary(ball)
  }

  const ballData = {
    over: ball.over,
    ball: ball.ball,
    batter: ball.batter,
    bowler: ball.bowler,
    runs: ball.runs,
    extra: ball.extra,
    extraRuns: ball.extraRuns,
    total: ball.total,
    wicket: ball.wicket,
  }

  try {
    const systemPrompt =
      "You are a live cricket commentator. Write exactly ONE short, energetic sentence of commentary using ONLY the provided ball JSON. Never invent player stats, match scores, venues, or events not in the JSON."
    const text = await callLlm(systemPrompt, `Ball: ${JSON.stringify(ballData)}`)
    if (text) return text.replace(/\s+/g, " ").trim()
  } catch {
    // Fallback below
  }

  return fallbackCommentary(ball)
}

function summarizeInningsStats(inningsBalls) {
  const score = scoreInnings(inningsBalls)
  const battersMap = new Map()
  const bowlersMap = new Map()
  let fours = 0
  let sixes = 0

  for (const b of inningsBalls) {
    if (!battersMap.has(b.batter)) {
      battersMap.set(b.batter, { name: b.batter, runs: 0, balls: 0, fours: 0, sixes: 0, out: false })
    }
    const bat = battersMap.get(b.batter)
    bat.runs += b.runs || 0
    if (b.extra !== "wide") bat.balls += 1
    if (b.runs === 4) {
      bat.fours += 1
      fours += 1
    }
    if (b.runs === 6) {
      bat.sixes += 1
      sixes += 1
    }
    if (b.wicket) bat.out = true

    if (!bowlersMap.has(b.bowler)) {
      bowlersMap.set(b.bowler, { name: b.bowler, runs: 0, legalBalls: 0, wickets: 0 })
    }
    const bowl = bowlersMap.get(b.bowler)
    bowl.runs += b.total || 0
    if (b.legal) bowl.legalBalls += 1
    if (b.wicket) bowl.wickets += 1
  }

  const batters = [...battersMap.values()].sort((a, b) => b.runs - a.runs || a.balls - b.balls)
  const bowlers = [...bowlersMap.values()]
    .map((bw) => ({
      ...bw,
      overs: `${Math.floor(bw.legalBalls / 6)}.${bw.legalBalls % 6}`,
    }))
    .sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)

  const last = inningsBalls[inningsBalls.length - 1]
  const lastBall = last
    ? {
        over: last.over,
        ball: last.ball,
        batter: last.batter,
        bowler: last.bowler,
        total: last.total,
        wicket: last.wicket,
        summary: last.summary,
      }
    : null

  return {
    score,
    fours,
    sixes,
    topScorer: batters[0] || null,
    topBowler: bowlers[0] || null,
    batters,
    bowlers,
    lastBall,
  }
}

function computeStats(match, cycleBalls) {
  const currentBalls = cycleBalls.filter((b) => b.innings === match.innings)
  const current = summarizeInningsStats(currentBalls)
  const prevBalls = match.innings === 2 ? cycleBalls.filter((b) => b.innings === 1) : []
  const previousInnings = prevBalls.length > 0 ? summarizeInningsStats(prevBalls) : null

  return {
    matchTitle: match.title,
    format: match.format,
    innings: match.innings,
    battingTeam: match.batting,
    bowlingTeam: match.bowling,
    target: match.target,
    ...current,
    ...(previousInnings ? { previousInnings } : {}),
  }
}

function fallbackAnswer(stats, question) {
  const q = question.toLowerCase()

  if (stats.score.legalBalls === 0 && !stats.lastBall) {
    return "No balls have been bowled in the current innings yet."
  }

  if (q.includes("top scorer") || q.includes("most runs") || q.includes("highest") || q.includes("best batter")) {
    if (!stats.topScorer) return "No batting stats are available yet."
    const s = stats.topScorer
    return `${s.name} is the top scorer with ${s.runs} runs off ${s.balls} balls (${s.fours} fours, ${s.sixes} sixes).`
  }

  if (q.includes("wicket") || q.includes("top bowler") || q.includes("best bowler") || q.includes("most wickets")) {
    if (!stats.topBowler) return "No bowling stats are available yet."
    const b = stats.topBowler
    return `${b.name} leads the bowling with ${b.wickets} wicket(s) for ${b.runs} runs in ${b.overs} overs.`
  }

  if (q.includes("last ball") || q.includes("recent")) {
    return stats.lastBall ? stats.lastBall.summary : "No balls bowled yet."
  }

  if (q.includes("six") || q.includes("6s") || q.includes("four") || q.includes("4s") || q.includes("boundar")) {
    return `So far in innings ${stats.innings}: ${stats.fours} fours and ${stats.sixes} sixes.`
  }

  if (q.includes("run rate") || q.includes("rr")) {
    return `The current run rate is ${stats.score.runRate}.`
  }

  if (q.includes("target") || q.includes("chase") || q.includes("need")) {
    if (stats.target == null) {
      return "There is no target yet because this is the first innings."
    }
    const remaining = Math.max(stats.target - stats.score.runs, 0)
    return `Target is ${stats.target}. ${stats.battingTeam} need ${remaining} more runs.`
  }

  if (q.includes("score") || q.includes("runs") || q.includes("overs") || q.includes("batting") || q.includes("summary") || q.includes("who is")) {
    return `${stats.battingTeam} are ${stats.score.runs}/${stats.score.wickets} in ${stats.score.overs} overs (RR ${stats.score.runRate}).`
  }

  return "I cannot answer that from the stored match data."
}

export async function answerMatchQuestion(match, cycleBalls, question) {
  const stats = computeStats(match, cycleBalls)
  // console.log("ASK DEBUG:", {
  //   innings: match.innings,
  //   cycle: match.cycle,
  //   cycleBallsCount: cycleBalls.length,
  //   score: stats.score,
  //   topScorer: stats.topScorer,
  // })

  try {
    const systemPrompt = [
      "You are a helpful cricket match stats assistant.",
      "Use the JSON in MATCH_DATA to answer the user's question.",
      "MATCH_DATA includes score, batters (with runs, balls, fours, sixes), bowlers (with wickets, runs, overs), topScorer, topBowler, fours, sixes, lastBall, and target.",
      "RULES:",
      "1. ONLY use facts and numbers present in MATCH_DATA. Never invent or guess any stat, weather, venue, or future outcome.",
      "2. If the question genuinely cannot be answered from MATCH_DATA (for example: stadium weather, who will win, player age, or off-field info), reply: I cannot answer that from the stored match data.",
      "3. Keep your answer concise (1-2 sentences).",
    ].join("\n")

    const answer = await callLlm(
      systemPrompt,
      `MATCH_DATA: ${JSON.stringify(stats)}\n\nQUESTION: ${question}`
    )
    // console.log("ASK LLM RAW ANSWER:", answer)
    if (answer) return answer
  } catch (err) {
    console.log("Ask LLM fallback:", err.message)
  }

  return fallbackAnswer(stats, question)
}

export async function generateInningsSummary(match, inningsBalls, score) {
  const stats = summarizeInningsStats(inningsBalls)

  const fallbackHighlights = [
    `${match.batting} finished on ${score.runs}/${score.wickets} in ${score.overs} overs (RR ${score.runRate}).`,
    stats.topScorer
      ? `Top scorer: ${stats.topScorer.name} with ${stats.topScorer.runs} off ${stats.topScorer.balls} balls.`
      : "No batters recorded runs.",
    stats.topBowler
      ? `Pick of the bowlers: ${stats.topBowler.name} (${stats.topBowler.wickets}/${stats.topBowler.runs} in ${stats.topBowler.overs} overs).`
      : "No bowlers recorded overs.",
  ]

  try {
    const systemPrompt =
      'Summarize this cricket innings into exactly 3 short highlights using ONLY the provided JSON stats. Respond ONLY with JSON: {"highlights": ["...", "...", "..."]}.'
    const result = await callLlm(
      systemPrompt,
      `INNINGS_STATS: ${JSON.stringify({ battingTeam: match.batting, score, topScorer: stats.topScorer, topBowler: stats.topBowler })}`,
      { json: true }
    )
    if (Array.isArray(result?.highlights) && result.highlights.length > 0) {
      return result.highlights.slice(0, 3)
    }
  } catch {
    // Fallback below
  }

  return fallbackHighlights
}