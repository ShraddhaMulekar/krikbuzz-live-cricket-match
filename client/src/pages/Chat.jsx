import { useEffect, useState } from "react"
import { useOutletContext } from "react-router"
import { getChatMessages, sendChatMessage } from "../api/client"
import { ChatBox } from "../components/ChatBox"
import { useAuth } from "../context/AuthContext"

export function ChatPage() {
  const { match, latestChat } = useOutletContext()
  const { token, user } = useAuth()
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    let cancelled = false

    async function loadHistory() {
      setLoading(true)
      try {
        const data = await getChatMessages(match.id, token)
        if (!cancelled) {
          setMessages(data.messages || [])
          setError("")
        }
      } catch (err) {
        if (!cancelled) setError(err.message || "Could not load chat.")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadHistory()
    return () => {
      cancelled = true
    }
  }, [match.id, token])

  useEffect(() => {
    if (!latestChat || latestChat.matchId !== match.id) return
    setMessages((prev) => {
      if (prev.some((m) => m.id === latestChat.id)) return prev
      return [...prev, latestChat]
    })
  }, [latestChat, match.id])

  async function handleSend(text) {
    const data = await sendChatMessage(match.id, text, token)
    if (data?.message) {
      setMessages((prev) => {
        if (prev.some((m) => m.id === data.message.id)) return prev
        return [...prev, data.message]
      })
    }
  }

  return (
    <ChatBox
      messages={messages}
      currentUserId={user?.id}
      loading={loading}
      error={error}
      onSend={handleSend}
    />
  )
}