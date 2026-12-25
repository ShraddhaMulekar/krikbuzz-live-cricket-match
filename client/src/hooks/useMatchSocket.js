import { useEffect, useRef, useState } from "react"

function buildWsUrl(matchId, since) {
  const apiUrl = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/$/, "")
  const wsBase = apiUrl.replace(/^http/i, "ws")
  return `${wsBase}/ws?matchId=${encodeURIComponent(matchId)}&since=${since}`
}

export function useMatchSocket({
  matchId,
  initialSeq = 0,
  enabled = true,
  onBall,
  onMatch,
  onEvent,
}) {
  const [status, setStatus] = useState("connecting")
  const lastSeqRef = useRef(initialSeq)
  const onBallRef = useRef(onBall)
  const onMatchRef = useRef(onMatch)
  const onEventRef = useRef(onEvent)

  onBallRef.current = onBall
  onMatchRef.current = onMatch
  onEventRef.current = onEvent

  useEffect(() => {
    if (initialSeq > lastSeqRef.current) {
      lastSeqRef.current = initialSeq
    }
  }, [initialSeq])

  useEffect(() => {
    if (!enabled || !matchId) return

    let closedByUser = false
    let socket = null
    let retryTimer = 0
    let attempt = 0

    function connect() {
      if (closedByUser) return
      setStatus(attempt === 0 ? "connecting" : "reconnecting")
      socket = new WebSocket(buildWsUrl(matchId, lastSeqRef.current))

      socket.onopen = () => {
        attempt = 0
        setStatus("live")
      }

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          if (data.type === "ball") {
            if (typeof data.seq === "number" && data.seq > lastSeqRef.current) {
              lastSeqRef.current = data.seq
            }
            onBallRef.current?.(data)
          } else if (data.type === "match" && data.match) {
            onMatchRef.current?.(data.match)
          } else {
            onEventRef.current?.(data)
          }
        } catch {
          // Ignore malformed frames
        }
      }

      socket.onclose = () => {
        if (closedByUser) return
        setStatus("reconnecting")
        const delay = Math.min(1000 * 2 ** attempt, 8000)
        attempt += 1
        retryTimer = window.setTimeout(connect, delay)
      }

      socket.onerror = () => {
        socket?.close()
      }
    }

    const startTimer = window.setTimeout(connect, 0)

    return () => {
      closedByUser = true
      window.clearTimeout(startTimer)
      window.clearTimeout(retryTimer)
      socket?.close()
    }
  }, [matchId, enabled])

  return { status }
}