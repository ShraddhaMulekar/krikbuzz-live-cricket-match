import { useOutletContext } from "react-router"
import { BallFeed } from "../components/BallFeed"

export function LivePage() {
  const { balls = [], latestSeq = 0, socketStatus = "connecting" } = useOutletContext() || {}
  
  return (
    <div className="mt-3">
      <p className="text-xs text-stone-500">
        Latest ball seq {latestSeq} · WebSocket {socketStatus}
      </p>
      <BallFeed balls={balls} />
    </div>
  )
}