import { useEffect, useState } from "react"
import { useOutletContext } from "react-router"
import { simulateMatch } from "../api/client"
import { SimulatorControls } from "../components/SimulatorControls"
import { useAuth } from "../context/AuthContext"

export function AdminPage() {
  const { match } = useOutletContext()
  const { token, user } = useAuth()
  const [running, setRunning] = useState(true)

  useEffect(() => {
    if (user?.role !== "admin") return
    simulateMatch(match.id, "status", token)
      .then((data) => setRunning(Boolean(data.running)))
      .catch(() => {})
  }, [match.id, token, user?.role])

  if (user?.role !== "admin") {
    return (
      <p role="alert" className="mt-4 rounded-2xl border border-rose-400/40 bg-rose-500/10 px-4 py-6 text-sm text-rose-200">
        Admin access only.
      </p>
    )
  }

  async function handleAction(action) {
    const data = await simulateMatch(match.id, action, token)
    setRunning(Boolean(data.running))
    return data
  }

  return <SimulatorControls running={running} onAction={handleAction} />
}