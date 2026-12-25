import { useOutletContext } from "react-router"
import { askMatch } from "../api/client"
import { AskBox } from "../components/AskBox"
import { useAuth } from "../context/AuthContext"

export function AskPage() {
  const { match } = useOutletContext()
  const { token } = useAuth()

  function handleAsk(question) {
    return askMatch(match.id, question, token)
  }

  return <AskBox onAsk={handleAsk} />
}