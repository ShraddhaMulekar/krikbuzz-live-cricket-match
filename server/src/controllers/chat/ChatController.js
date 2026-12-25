import { ChatMessageModel } from "../../models/chatMessageModel.js"
import { MatchModel } from "../../models/matchModel.js"
import { UserModel } from "../../models/userModel.js"
import { moderateMessage } from "../../services/ai.js"
import { broadcastToMatch } from "../../ws/hub.js"

function publicChat(doc) {
  return {
    id: doc._id,
    matchId: doc.matchId,
    userId: doc.userId,
    userName: doc.userName,
    text: doc.text,
    createdAt: doc.createdAt,
  }
}

export async function listChatMessages(req, res) {
  try {
    const match = await MatchModel.findById(req.params.id)
    if (!match) {
      return res.status(404).json({ status: false, message: "Match not found." })
    }

    const messages = await ChatMessageModel.find({ matchId: match._id })
      .sort({ createdAt: -1 })
      .limit(50)

    return res.json({
      status: true,
      messages: messages.reverse().map(publicChat),
    })
  } catch {
    return res.status(500).json({ status: false, message: "Could not load chat messages." })
  }
}

export async function postChatMessage(req, res) {
  const rawText = req.body?.text
  if (typeof rawText !== "string" || rawText.trim().length === 0) {
    return res.status(400).json({ status: false, message: "Message text is required." })
  }

  const text = rawText.trim()
  if (text.length > 500) {
    return res.status(400).json({
      status: false,
      message: "Message must be 500 characters or fewer.",
    })
  }

  try {
    const match = await MatchModel.findById(req.params.id)
    if (!match) {
      return res.status(404).json({ status: false, message: "Match not found." })
    }

    const moderation = await moderateMessage(text)
    if (!moderation.allowed) {
      return res.status(422).json({
        status: false,
        message: moderation.reason || "Message blocked by moderation.",
      })
    }

    const user = await UserModel.findById(req.user.id).select("name")
    const userName = user?.name || req.user.email || "Fan"

    const created = await ChatMessageModel.create({
      matchId: match._id,
      userId: req.user.id,
      userName,
      text,
    })

    const payload = publicChat(created)
    broadcastToMatch(match._id, { type: "chat", message: payload })

    return res.status(201).json({ status: true, message: payload })
  } catch {
    return res.status(500).json({ status: false, message: "Could not send message." })
  }
}