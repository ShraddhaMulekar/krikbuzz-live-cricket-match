import { useState } from "react"

const SUGGESTIONS = [
  "Who is the top scorer?",
  "Who has the most wickets?",
  "What is the current run rate?",
  "What is the weather at the stadium?",
]

const SpeechRecognition =
  typeof window !== "undefined"
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null

export function AskBox({ onAsk }) {
  const [question, setQuestion] = useState("")
  const [loading, setLoading] = useState(false)
  const [listening, setListening] = useState(false)
  const [error, setError] = useState("")
  const [history, setHistory] = useState([])

  async function submitQuestion(qText, { speak = false } = {}) {
    const clean = qText.trim()
    if (!clean || loading) return

    setLoading(true)
    setError("")
    try {
      const data = await onAsk(clean)
      setHistory((prev) => [{ question: clean, answer: data.answer }, ...prev])
      setQuestion("")

      if (speak && typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel()
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(data.answer))
      }
    } catch (err) {
      setError(err.message || "Could not answer that question.")
    } finally {
      setLoading(false)
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    submitQuestion(question)
  }

  function handleVoice() {
    if (!SpeechRecognition || listening || loading) return
    const recognition = new SpeechRecognition()
    recognition.lang = "en-IN"
    recognition.interimResults = false

    setListening(true)
    setError("")

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || ""
      setListening(false)
      if (transcript) {
        setQuestion(transcript)
        submitQuestion(transcript, { speak: true })
      }
    }

    recognition.onerror = () => {
      setListening(false)
      setError("Could not capture voice. Please type your question.")
    }

    recognition.onend = () => {
      setListening(false)
    }

    recognition.start()
  }

  return (
    <section className="mt-4 flex flex-col gap-4" aria-labelledby="ask-title">
      <div>
        <h2 id="ask-title" className="text-lg font-medium text-white">
          Ask the match
        </h2>
        <p className="mt-1 text-xs text-stone-400">
          Answers strictly from stored match data — never invents stats.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            disabled={loading}
            onClick={() => submitQuestion(s)}
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-stone-300 hover:bg-white/10 disabled:opacity-50"
          >
            {s}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <label htmlFor="ask-input" className="sr-only">
          Ask a question about the match
        </label>
        <input
          id="ask-input"
          type="text"
          maxLength={300}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about top scorer, wickets, run rate…"
          className="flex-1 rounded-xl border border-white/15 bg-stone-900 px-3.5 py-2.5 text-sm text-white placeholder:text-stone-500 focus:border-emerald-400 focus:outline-none"
        />
        {SpeechRecognition ? (
          <button
            type="button"
            disabled={loading || listening}
            onClick={handleVoice}
            aria-label="Ask by voice"
            className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
              listening
                ? "border-rose-400 bg-rose-500/20 text-rose-200"
                : "border-white/15 text-stone-200 hover:bg-white/5"
            }`}
          >
            {listening ? "👂🏿" : "🎙️"}
          </button>
        ) : null}
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-stone-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Thinking…" : "Ask"}
        </button>
      </form>

      {error ? (
        <p role="alert" className="rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
          {error}
        </p>
      ) : null}

      {history.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/15 px-4 py-8 text-center text-sm text-stone-400">
          Tap a suggestion, speak, or type a question above.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {history.map((item, idx) => (
            <li key={idx} className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs font-medium text-emerald-300">Q: {item.question}</p>
              <p className="mt-1.5 text-sm leading-6 text-stone-100">{item.answer}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}