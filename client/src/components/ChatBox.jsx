import { useEffect, useRef, useState } from "react"
import { ChatMessage } from "./ChatMessage"

export function ChatBox({ messages, currentUserId, loading, error, onSend }) {
  const [text, setText] = useState("")
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState("")
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages.length])

  async function handleSubmit(e) {
    e.preventDefault()
    const clean = text.trim()
    if (!clean || sending) return

    setSending(true)
    setSendError("")
    try {
      await onSend(clean)
      setText("")
    } catch (err) {
      setSendError(err.message || "Could not send message.")
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="mt-4 flex flex-col gap-3" aria-labelledby="chat-title">
      <div className="flex items-baseline justify-between">
        <h2 id="chat-title" className="text-lg font-medium text-white">
          Fan chat
        </h2>
        <span className="text-xs text-stone-400">Max 5 msgs / 10s · Moderated</span>
      </div>

      {error ? (
        <p role="alert" className="rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
          {error}
        </p>
      ) : null}

      <div className="max-h-80 overflow-y-auto rounded-2xl border border-white/10 bg-white/5 p-3">
        {loading ? (
          <p className="py-6 text-center text-sm text-stone-400" role="status">
            Loading chat…
          </p>
        ) : messages.length === 0 ? (
          <p className="py-6 text-center text-sm text-stone-400">
            No messages yet. Say hi to fellow fans!
          </p>
        ) : (
          <ol className="flex flex-col gap-2">
            {messages.map((msg) => (
              <ChatMessage
                key={msg.id}
                message={msg}
                isOwn={String(msg.userId) === String(currentUserId)}
              />
            ))}
          </ol>
        )}
        <div ref={bottomRef} />
      </div>

      {sendError ? (
        <p role="alert" className="rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
          {sendError}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <label htmlFor="chat-input" className="sr-only">
          Chat message
        </label>
        <input
          id="chat-input"
          type="text"
          maxLength={500}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Cheer for your team…"
          className="flex-1 rounded-xl border border-white/15 bg-stone-900 px-3.5 py-2.5 text-sm text-white placeholder:text-stone-500 focus:border-emerald-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-stone-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {sending ? "Sending…" : "Send"}
        </button>
      </form>
    </section>
  )
}