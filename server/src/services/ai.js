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

function containsBlockedTerm(text) {
  const lower = text.toLowerCase()
  return BLOCKED_TERMS.some((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    return new RegExp(`\\b${escaped}\\b`, "i").test(lower)
  })
}

async function callLlmJson(systemPrompt, userPrompt) {
  const geminiKey = process.env.GEMINI_API_KEY
  const groqKey = process.env.GROQ_API_KEY

  if (geminiKey) {
    const model = process.env.GEMINI_MODEL || "gemini-2.0-flash"
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
        },
      }),
    })
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`)
    const data = await res.json()
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}"
    return JSON.parse(raw)
  }

  if (groqKey) {
    const model = process.env.GROQ_MODEL || "llama-3.1-8b-instant"
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${groqKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    })
    if (!res.ok) throw new Error(`Groq HTTP ${res.status}`)
    const data = await res.json()
    const raw = data?.choices?.[0]?.message?.content || "{}"
    return JSON.parse(raw)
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
    const result = await callLlmJson(systemPrompt, `Message: ${JSON.stringify(text)}`)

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