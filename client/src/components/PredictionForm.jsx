import { useState } from "react"

const BUCKET_OPTIONS = [
  { value: "0-5", label: "0–5 runs", hint: "Tight over" },
  { value: "6-10", label: "6–10 runs", hint: "Steady" },
  { value: "11+", label: "11+ runs", hint: "Big over" },
]

export function PredictionForm({ nextOver, innings, maxOvers, alreadyPredicted, onSubmit }) {
  const [bucket, setBucket] = useState("6-10")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const disabled = submitting || alreadyPredicted || nextOver > maxOvers

  async function handleSubmit(e) {
    e.preventDefault()
    if (disabled) return
    setSubmitting(true)
    setError("")
    setSuccess("")
    try {
      await onSubmit({ innings, over: nextOver, bucket })
      setSuccess(`Locked in ${bucket} for Over ${nextOver}!`)
    } catch (err) {
      setError(err.message || "Could not submit prediction.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-white/10 bg-white/5 p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-medium text-white">
          {nextOver <= maxOvers ? `Predict Over ${nextOver}` : "Innings complete"}
        </h2>
        <span className="text-xs text-stone-400">Innings {innings}</span>
      </div>
      <p className="mt-1 text-xs text-stone-400">
        10 pts for exact bucket · 3 pts for adjacent bucket · locks when Over {nextOver} starts.
      </p>

      <fieldset className="mt-4 grid grid-cols-3 gap-2" disabled={disabled}>
        <legend className="sr-only">Runs bucket</legend>
        {BUCKET_OPTIONS.map((opt) => (
          <label
            key={opt.value}
            className={`cursor-pointer rounded-xl border p-3 text-center transition ${
              bucket === opt.value
                ? "border-emerald-400 bg-emerald-500/15 text-white"
                : "border-white/10 bg-stone-900/70 text-stone-300 hover:bg-white/5"
            } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
          >
            <input
              type="radio"
              name="bucket"
              value={opt.value}
              checked={bucket === opt.value}
              onChange={() => setBucket(opt.value)}
              className="sr-only"
            />
            <span className="block text-sm font-semibold">{opt.label}</span>
            <span className="mt-0.5 block text-[11px] text-stone-400">{opt.hint}</span>
          </label>
        ))}
      </fieldset>

      {error ? (
        <p role="alert" className="mt-3 rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
          {error}
        </p>
      ) : null}

      {success ? (
        <p role="status" className="mt-3 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
          {success}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={disabled}
        className="mt-4 w-full rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-stone-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {alreadyPredicted
          ? `Already predicted Over ${nextOver}`
          : submitting
            ? "Submitting…"
            : `Submit prediction for Over ${nextOver}`}
      </button>
    </form>
  )
}