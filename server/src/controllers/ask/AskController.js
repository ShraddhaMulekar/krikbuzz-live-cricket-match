import { BallModel } from "../../models/ballModel.js"
import { MatchModel } from "../../models/matchModel.js"
import { answerMatchQuestion } from "../../services/ai.js"

export async function askMatch(req, res) {
  const rawQuestion = req.body?.question
  if (typeof rawQuestion !== "string" || rawQuestion.trim().length === 0) {
    return res.status(400).json({ status: false, message: "question is required." })
  }

  const question = rawQuestion.trim()
  if (question.length > 300) {
    return res.status(400).json({
      status: false,
      message: "question must be 300 characters or fewer.",
    })
  }

  try {
    const match = await MatchModel.findById(req.params.id)
    if (!match) {
      return res.status(404).json({ status: false, message: "Match not found." })
    }

    const cycleBalls = await BallModel.find({
      matchId: match._id,
      cycle: match.cycle,
    }).sort({ seq: 1 })

    const answer = await answerMatchQuestion(match, cycleBalls, question)
    return res.json({ status: true, answer })
  } catch {
    return res.status(500).json({ status: false, message: "Could not answer question." })
  }
}