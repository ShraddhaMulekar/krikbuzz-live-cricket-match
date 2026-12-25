import { useState } from "react"

export function SimulatorControls({ running, onAction }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  async function trigger(action) {
    setBusy(true)
    setError("")
    setMessage("")
    try {
      const data = await onAction(action)
      setMessage(
        action === "step"
          ? "Delivered 1 ball."
          : data.running
            ? "Simulator resumed (every 3s)."
            : "Simulator paused."
      )
    } catch (err) {
      setError(err.message || "Action failed.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium text-white">Simulator controls</h2>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
            running ? "bg-emerald-500/20 text-emerald-300" : "bg-stone-800 text-stone-400"
          }`}
        >
          {running ? "Running" : "Paused"}
        </span>
      </div>
      <p className="mt-1 text-xs text-stone-400">
        Admin-only controls for the demo match simulator.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => trigger("step")}
          className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-stone-950 hover:bg-emerald-400 disabled:opacity-50"
        >
          Deliver 1 ball
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => trigger("pause")}
          className="rounded-xl border border-white/15 px-4 py-2 text-sm font-medium text-stone-200 hover:bg-white/5 disabled:opacity-50"
        >
          Pause
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => trigger("resume")}
          className="rounded-xl border border-white/15 px-4 py-2 text-sm font-medium text-stone-200 hover:bg-white/5 disabled:opacity-50"
        >
          Resume
        </button>
      </div>

      {message ? (
        <p role="status" className="mt-3 text-sm text-emerald-300">
          {message}
        </p>
      ) : null}

      {error ? (
        <p role="alert" className="mt-3 text-sm text-rose-300">
          {error}
        </p>
      ) : null}
    </section>
  )
}