const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/$/, "")
const AUTH_KEY = "krikbuzz_auth"

export function getStoredAuth() {
  try {
    const raw = localStorage.getItem(AUTH_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function saveAuth(auth) {
  localStorage.setItem(AUTH_KEY, JSON.stringify(auth))
}

export function clearAuth() {
  localStorage.removeItem(AUTH_KEY)
}

export function toPublicUser(user) {
  if (!user) return null
  return {
    id: user.id || user._id || null,
    name: user.name,
    email: user.email,
    role: user.role,
  }
}

export async function apiRequest(path, { method = "GET", body, token } = {}) {
  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    const error = new Error("Cannot reach the server. Start it, then try again.")
    error.status = 0
    throw error
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok || data.status === false) {
    const error = new Error(data.message || "Something went wrong.")
    error.status = response.status
    throw error
  }
  return data
}

export function signup(payload) {
  return apiRequest("/api/auth/signup", { method: "POST", body: payload })
}

export function login(payload) {
  return apiRequest("/api/auth/login", { method: "POST", body: payload })
}

export function getMatches(token) {
  return apiRequest("/api/matches", { token })
}

export function getMatch(matchId, token) {
  return apiRequest(`/api/matches/${matchId}`, { token })
}

export function getBalls(matchId, since, token) {
  const seq = Number.isInteger(since) ? since : 0
  return apiRequest(`/api/matches/${matchId}/balls?since=${seq}`, { token })
}

export function createPrediction(matchId, payload, token) {
  return apiRequest(`/api/matches/${matchId}/predictions`, {
    method: "POST",
    body: payload,
    token,
  })
}

export function getMyPredictions(matchId, token) {
  return apiRequest(`/api/matches/${matchId}/predictions/mine`, { token })
}

export function getLeaderboard(matchId, token) {
  return apiRequest(`/api/matches/${matchId}/leaderboard`, { token })
}

export function getChatMessages(matchId, token) {
  return apiRequest(`/api/matches/${matchId}/chat`, { token })
}

export function sendChatMessage(matchId, text, token) {
  return apiRequest(`/api/matches/${matchId}/chat`, {
    method: "POST",
    body: { text },
    token,
  })
}

export function askMatch(matchId, question, token) {
  return apiRequest(`/api/matches/${matchId}/ask`, {
    method: "POST",
    body: { question },
    token,
  })
}

export function simulateMatch(matchId, action, token) {
  return apiRequest(`/api/matches/${matchId}/simulate`, {
    method: "POST",
    body: { action },
    token,
  })
}