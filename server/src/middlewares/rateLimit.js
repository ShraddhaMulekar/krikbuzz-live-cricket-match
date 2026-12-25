const WINDOW_MS = 10_000
const MAX_MESSAGES = 5
const userBuckets = new Map() // key -> number[] (timestamps in ms)

export function chatRateLimit(req, res, next) {
  const key = req.user?.id ? String(req.user.id) : req.ip
  const now = Date.now()
  const cutoff = now - WINDOW_MS

  const recent = (userBuckets.get(key) || []).filter((ts) => ts > cutoff)

  if (recent.length >= MAX_MESSAGES) {
    userBuckets.set(key, recent)
    return res.status(429).json({
      status: false,
      message: "Slow down! Max 5 chat messages per 10 seconds.",
    })
  }

  recent.push(now)
  userBuckets.set(key, recent)
  return next()
}